package com.eyos.fintrack.service;

import com.eyos.fintrack.dto.BudgetResponse;
import com.eyos.fintrack.dto.DashboardResponse;
import com.eyos.fintrack.dto.GoalResponse;
import com.eyos.fintrack.dto.ReportResponse;
import com.eyos.fintrack.entity.BudgetStatus;
import com.eyos.fintrack.entity.Category;
import com.eyos.fintrack.entity.Expense;
import com.eyos.fintrack.entity.GoalStatus;
import com.eyos.fintrack.entity.Income;
import com.eyos.fintrack.entity.PaymentMethod;
import com.eyos.fintrack.entity.Recurrence;
import com.eyos.fintrack.exception.BadRequestException;
import com.eyos.fintrack.repository.CategoryRepository;
import com.eyos.fintrack.repository.ExpenseRepository;
import com.eyos.fintrack.repository.IncomeRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

// Builds the Reports page and the Dashboard overview from income, expenses, budgets and goals.
// It only reads data: nothing here changes the database.
@Service
public class ReportService {

    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);
    private static final String FALLBACK_NAME = "Other";
    private static final String FALLBACK_COLOR = "#9AA7B8";
    private static final long MAX_RANGE_DAYS = 1830; // about 5 years

    private final ExpenseRepository expenseRepository;
    private final IncomeRepository incomeRepository;
    private final CategoryRepository categoryRepository;
    private final BudgetService budgetService;
    private final GoalService goalService;

    public ReportService(ExpenseRepository expenseRepository,
                         IncomeRepository incomeRepository,
                         CategoryRepository categoryRepository,
                         BudgetService budgetService,
                         GoalService goalService) {
        this.expenseRepository = expenseRepository;
        this.incomeRepository = incomeRepository;
        this.categoryRepository = categoryRepository;
        this.budgetService = budgetService;
        this.goalService = goalService;
    }

    // ---------------------------------------------------------------- Reports page

    @Transactional(readOnly = true)
    public ReportResponse report(Long userId, LocalDate from, LocalDate to) {
        if (from == null || to == null || to.isBefore(from)) {
            throw new BadRequestException("Choose a valid date range");
        }
        if (ChronoUnit.DAYS.between(from, to) > MAX_RANGE_DAYS) {
            throw new BadRequestException("The date range can be at most 5 years");
        }

        // Records inside the range, plus repeating records that started earlier and still apply
        List<Expense> expenses = new ArrayList<>(expenseRepository
                .findByUserIdAndExpenseDateBetweenOrderByExpenseDateDescIdDesc(userId, from, to));
        expenses.addAll(expenseRepository
                .findByUserIdAndRecurrenceNotAndExpenseDateBefore(userId, Recurrence.NONE, from));
        List<Income> incomes = new ArrayList<>(incomeRepository
                .findByUserIdAndIncomeDateBetweenOrderByIncomeDateDescIdDesc(userId, from, to));
        incomes.addAll(incomeRepository
                .findByUserIdAndRecurrenceNotAndIncomeDateBefore(userId, Recurrence.NONE, from));
        Map<Long, Category> categories = categoriesFor(userId);

        // Every amount is converted to the part that belongs to from..to
        BigDecimal totalIncome = sumIncomes(incomes, from, to);
        BigDecimal totalExpenses = sumExpenses(expenses, from, to);

        // Average per day, counting only the days that have already happened
        LocalDate today = LocalDate.now();
        LocalDate lastDay = to.isAfter(today) ? today : to;
        long days = lastDay.isBefore(from) ? 1 : ChronoUnit.DAYS.between(from, lastDay) + 1;
        BigDecimal spentSoFar = lastDay.isBefore(from) ? totalExpenses : sumExpenses(expenses, from, lastDay);
        BigDecimal averageDaily = spentSoFar.divide(BigDecimal.valueOf(days), 2, RoundingMode.HALF_UP);

        return new ReportResponse(
                from,
                to,
                totalIncome,
                totalExpenses,
                totalIncome.subtract(totalExpenses),
                savingsRate(totalIncome, totalExpenses),
                averageDaily,
                biggestExpense(expenses, from, to),
                categoryTotals(expenses, categories, totalExpenses, from, to),
                sourceTotals(incomes, totalIncome, from, to),
                paymentTotals(expenses, totalExpenses, from, to),
                monthTotals(incomes, expenses, YearMonth.from(from), YearMonth.from(to), from, to));
    }

    // ---------------------------------------------------------------- Dashboard

    @Transactional(readOnly = true)
    public DashboardResponse dashboard(Long userId) {
        YearMonth current = YearMonth.now();
        YearMonth first = current.minusMonths(5);
        LocalDate start = first.atDay(1);
        LocalDate end = current.atEndOfMonth();

        // One query per table for the last 6 months, then everything else is worked out in memory
        List<Expense> recentExpenses = expenseRepository
                .findByUserIdAndExpenseDateBetweenOrderByExpenseDateDescIdDesc(userId, start, end);
        List<Income> recentIncomes = incomeRepository
                .findByUserIdAndIncomeDateBetweenOrderByIncomeDateDescIdDesc(userId, start, end);

        // For the totals we also need repeating records that started before these 6 months
        List<Expense> expenses = new ArrayList<>(recentExpenses);
        expenses.addAll(expenseRepository
                .findByUserIdAndRecurrenceNotAndExpenseDateBefore(userId, Recurrence.NONE, start));
        List<Income> incomes = new ArrayList<>(recentIncomes);
        incomes.addAll(incomeRepository
                .findByUserIdAndRecurrenceNotAndIncomeDateBefore(userId, Recurrence.NONE, start));
        Map<Long, Category> categories = categoriesFor(userId);

        List<ReportResponse.MonthTotal> months = monthTotals(incomes, expenses, first, current, start, end);
        ReportResponse.MonthTotal now = months.get(months.size() - 1);
        ReportResponse.MonthTotal before = months.get(months.size() - 2);

        LocalDate monthStart = current.atDay(1);
        LocalDate monthEnd = current.atEndOfMonth();
        List<ReportResponse.CategoryTotal> topCategories =
                categoryTotals(expenses, categories, now.expenses(), monthStart, monthEnd).stream().limit(5).toList();

        List<BudgetResponse> budgets = budgetService.list(userId);
        List<BudgetResponse> alerts = budgets.stream()
                .filter(b -> b.status() != BudgetStatus.ON_TRACK)
                .limit(3)
                .toList();

        List<GoalResponse> goals = goalService.list(userId);
        List<GoalResponse> topGoals = goals.stream()
                .filter(g -> g.status() != GoalStatus.COMPLETED)
                .sorted(Comparator.comparing(GoalResponse::percentSaved).reversed())
                .limit(3)
                .toList();

        return new DashboardResponse(
                current.getYear(),
                current.getMonthValue(),
                now.income(),
                now.expenses(),
                now.income().subtract(now.expenses()),
                before.income(),
                before.expenses(),
                savingsRate(now.income(), now.expenses()),
                topCategories,
                months,
                recentItems(recentIncomes, recentExpenses, categories),
                budgets.size(),
                alerts,
                goals.size(),
                (int) goals.stream().filter(g -> g.status() == GoalStatus.COMPLETED).count(),
                goals.stream().map(GoalResponse::savedAmount).reduce(BigDecimal.ZERO, BigDecimal::add),
                goals.stream().map(GoalResponse::targetAmount).reduce(BigDecimal.ZERO, BigDecimal::add),
                topGoals);
    }

    // ---------------------------------------------------------------- helpers

    private Map<Long, Category> categoriesFor(Long userId) {
        Map<Long, Category> map = new HashMap<>();
        for (Category c : categoryRepository.findAvailableForUser(userId)) {
            map.put(c.getId(), c);
        }
        return map;
    }

    // The part of one record that belongs to the period from..to (see RecurrenceCalculator)
    private BigDecimal expenseIn(Expense e, LocalDate from, LocalDate to) {
        return RecurrenceCalculator.amountInRange(e.getAmount(), e.getRecurrence(), e.getExpenseDate(), from, to);
    }

    private BigDecimal incomeIn(Income i, LocalDate from, LocalDate to) {
        return RecurrenceCalculator.amountInRange(i.getAmount(), i.getRecurrence(), i.getIncomeDate(), from, to);
    }

    private BigDecimal sumExpenses(List<Expense> expenses, LocalDate from, LocalDate to) {
        return expenses.stream().map(e -> expenseIn(e, from, to)).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private BigDecimal sumIncomes(List<Income> incomes, LocalDate from, LocalDate to) {
        return incomes.stream().map(i -> incomeIn(i, from, to)).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    // part / total as a percent with one decimal; 0 when the total is 0
    private BigDecimal percent(BigDecimal part, BigDecimal total) {
        if (total.signum() == 0) return BigDecimal.ZERO;
        return part.multiply(HUNDRED).divide(total, 1, RoundingMode.HALF_UP);
    }

    // (income - expenses) / income, or null if there is no income
    private BigDecimal savingsRate(BigDecimal income, BigDecimal expenses) {
        if (income.signum() == 0) return null;
        return income.subtract(expenses).multiply(HUNDRED).divide(income, 1, RoundingMode.HALF_UP);
    }

    private ReportResponse.TopExpense biggestExpense(List<Expense> expenses, LocalDate from, LocalDate to) {
        Expense best = null;
        BigDecimal bestAmount = BigDecimal.ZERO;
        for (Expense e : expenses) {
            BigDecimal amount = expenseIn(e, from, to);
            if (amount.compareTo(bestAmount) > 0) {
                best = e;
                bestAmount = amount;
            }
        }
        return best == null ? null : new ReportResponse.TopExpense(best.getTitle(), bestAmount, best.getExpenseDate());
    }

    private List<ReportResponse.CategoryTotal> categoryTotals(
            List<Expense> expenses, Map<Long, Category> categories, BigDecimal totalExpenses,
            LocalDate from, LocalDate to) {
        Map<Long, BigDecimal> byCategory = new LinkedHashMap<>();
        for (Expense e : expenses) {
            BigDecimal amount = expenseIn(e, from, to);
            if (amount.signum() != 0) {
                byCategory.merge(e.getCategoryId(), amount, BigDecimal::add);
            }
        }
        List<ReportResponse.CategoryTotal> result = new ArrayList<>();
        byCategory.forEach((categoryId, total) -> {
            Category c = categories.get(categoryId);
            result.add(new ReportResponse.CategoryTotal(
                    c != null ? c.getName() : FALLBACK_NAME,
                    c != null ? c.getColor() : FALLBACK_COLOR,
                    total,
                    percent(total, totalExpenses)));
        });
        result.sort(Comparator.comparing(ReportResponse.CategoryTotal::total).reversed());
        return result;
    }

    private List<ReportResponse.SourceTotal> sourceTotals(
            List<Income> incomes, BigDecimal totalIncome, LocalDate from, LocalDate to) {
        Map<String, BigDecimal> bySource = new LinkedHashMap<>();
        for (Income i : incomes) {
            BigDecimal amount = incomeIn(i, from, to);
            if (amount.signum() != 0) {
                bySource.merge(i.getSource().trim(), amount, BigDecimal::add);
            }
        }
        List<ReportResponse.SourceTotal> result = new ArrayList<>();
        bySource.forEach((name, total) ->
                result.add(new ReportResponse.SourceTotal(name, total, percent(total, totalIncome))));
        result.sort(Comparator.comparing(ReportResponse.SourceTotal::total).reversed());
        return result;
    }

    private List<ReportResponse.PaymentTotal> paymentTotals(
            List<Expense> expenses, BigDecimal totalExpenses, LocalDate from, LocalDate to) {
        Map<PaymentMethod, BigDecimal> byMethod = new LinkedHashMap<>();
        for (Expense e : expenses) {
            BigDecimal amount = expenseIn(e, from, to);
            if (amount.signum() != 0) {
                byMethod.merge(e.getPaymentMethod(), amount, BigDecimal::add);
            }
        }
        List<ReportResponse.PaymentTotal> result = new ArrayList<>();
        byMethod.forEach((method, total) ->
                result.add(new ReportResponse.PaymentTotal(method, total, percent(total, totalExpenses))));
        result.sort(Comparator.comparing(ReportResponse.PaymentTotal::total).reversed());
        return result;
    }

    // One entry for every month from "first" to "last", even months with no data (they show 0).
    // Every record is converted to the part that belongs to that month (clipped to rangeFrom..rangeTo)
    private List<ReportResponse.MonthTotal> monthTotals(
            List<Income> incomes, List<Expense> expenses, YearMonth first, YearMonth last,
            LocalDate rangeFrom, LocalDate rangeTo) {
        List<ReportResponse.MonthTotal> result = new ArrayList<>();
        for (YearMonth ym = first; !ym.isAfter(last); ym = ym.plusMonths(1)) {
            LocalDate from = ym.atDay(1).isBefore(rangeFrom) ? rangeFrom : ym.atDay(1);
            LocalDate to = ym.atEndOfMonth().isAfter(rangeTo) ? rangeTo : ym.atEndOfMonth();
            result.add(new ReportResponse.MonthTotal(
                    ym.getYear(),
                    ym.getMonthValue(),
                    sumIncomes(incomes, from, to),
                    sumExpenses(expenses, from, to)));
        }
        return result;
    }

    // The 6 newest records from income and expenses together
    private List<DashboardResponse.RecentItem> recentItems(
            List<Income> incomes, List<Expense> expenses, Map<Long, Category> categories) {
        List<DashboardResponse.RecentItem> all = new ArrayList<>();
        for (Income i : incomes) {
            all.add(new DashboardResponse.RecentItem(
                    "INCOME", i.getSource(), i.getAmount(), i.getIncomeDate(), null));
        }
        for (Expense e : expenses) {
            Category c = categories.get(e.getCategoryId());
            all.add(new DashboardResponse.RecentItem(
                    "EXPENSE", e.getTitle(), e.getAmount(), e.getExpenseDate(),
                    c != null ? c.getColor() : FALLBACK_COLOR));
        }
        all.sort(Comparator.comparing(DashboardResponse.RecentItem::date).reversed());
        return all.stream().limit(6).toList();
    }
}