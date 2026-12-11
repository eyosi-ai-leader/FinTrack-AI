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

        List<Expense> expenses = expenseRepository
                .findByUserIdAndExpenseDateBetweenOrderByExpenseDateDescIdDesc(userId, from, to);
        List<Income> incomes = incomeRepository
                .findByUserIdAndIncomeDateBetweenOrderByIncomeDateDescIdDesc(userId, from, to);
        Map<Long, Category> categories = categoriesFor(userId);

        BigDecimal totalIncome = sumIncomes(incomes);
        BigDecimal totalExpenses = sumExpenses(expenses);

        // Average per day, counting only the days that have already happened
        LocalDate today = LocalDate.now();
        LocalDate lastDay = to.isAfter(today) ? today : to;
        long days = lastDay.isBefore(from) ? 1 : ChronoUnit.DAYS.between(from, lastDay) + 1;
        BigDecimal averageDaily = totalExpenses.divide(BigDecimal.valueOf(days), 2, RoundingMode.HALF_UP);

        return new ReportResponse(
                from,
                to,
                totalIncome,
                totalExpenses,
                totalIncome.subtract(totalExpenses),
                savingsRate(totalIncome, totalExpenses),
                averageDaily,
                biggestExpense(expenses),
                categoryTotals(expenses, categories, totalExpenses),
                sourceTotals(incomes, totalIncome),
                paymentTotals(expenses, totalExpenses),
                monthTotals(incomes, expenses, YearMonth.from(from), YearMonth.from(to)));
    }

    // ---------------------------------------------------------------- Dashboard

    @Transactional(readOnly = true)
    public DashboardResponse dashboard(Long userId) {
        YearMonth current = YearMonth.now();
        YearMonth first = current.minusMonths(5);
        LocalDate start = first.atDay(1);
        LocalDate end = current.atEndOfMonth();

        // One query per table for the last 6 months, then everything else is worked out in memory
        List<Expense> expenses = expenseRepository
                .findByUserIdAndExpenseDateBetweenOrderByExpenseDateDescIdDesc(userId, start, end);
        List<Income> incomes = incomeRepository
                .findByUserIdAndIncomeDateBetweenOrderByIncomeDateDescIdDesc(userId, start, end);
        Map<Long, Category> categories = categoriesFor(userId);

        List<ReportResponse.MonthTotal> months = monthTotals(incomes, expenses, first, current);
        ReportResponse.MonthTotal now = months.get(months.size() - 1);
        ReportResponse.MonthTotal before = months.get(months.size() - 2);

        LocalDate monthStart = current.atDay(1);
        List<Expense> monthExpenses = expenses.stream()
                .filter(e -> !e.getExpenseDate().isBefore(monthStart)).toList();
        List<ReportResponse.CategoryTotal> topCategories =
                categoryTotals(monthExpenses, categories, now.expenses()).stream().limit(5).toList();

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
                recentItems(incomes, expenses, categories),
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

    private BigDecimal sumExpenses(List<Expense> expenses) {
        return expenses.stream().map(Expense::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private BigDecimal sumIncomes(List<Income> incomes) {
        return incomes.stream().map(Income::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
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

    private ReportResponse.TopExpense biggestExpense(List<Expense> expenses) {
        return expenses.stream()
                .max(Comparator.comparing(Expense::getAmount))
                .map(e -> new ReportResponse.TopExpense(e.getTitle(), e.getAmount(), e.getExpenseDate()))
                .orElse(null);
    }

    private List<ReportResponse.CategoryTotal> categoryTotals(
            List<Expense> expenses, Map<Long, Category> categories, BigDecimal totalExpenses) {
        Map<Long, BigDecimal> byCategory = new LinkedHashMap<>();
        for (Expense e : expenses) {
            byCategory.merge(e.getCategoryId(), e.getAmount(), BigDecimal::add);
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

    private List<ReportResponse.SourceTotal> sourceTotals(List<Income> incomes, BigDecimal totalIncome) {
        Map<String, BigDecimal> bySource = new LinkedHashMap<>();
        for (Income i : incomes) {
            bySource.merge(i.getSource().trim(), i.getAmount(), BigDecimal::add);
        }
        List<ReportResponse.SourceTotal> result = new ArrayList<>();
        bySource.forEach((name, total) ->
                result.add(new ReportResponse.SourceTotal(name, total, percent(total, totalIncome))));
        result.sort(Comparator.comparing(ReportResponse.SourceTotal::total).reversed());
        return result;
    }

    private List<ReportResponse.PaymentTotal> paymentTotals(List<Expense> expenses, BigDecimal totalExpenses) {
        Map<PaymentMethod, BigDecimal> byMethod = new LinkedHashMap<>();
        for (Expense e : expenses) {
            byMethod.merge(e.getPaymentMethod(), e.getAmount(), BigDecimal::add);
        }
        List<ReportResponse.PaymentTotal> result = new ArrayList<>();
        byMethod.forEach((method, total) ->
                result.add(new ReportResponse.PaymentTotal(method, total, percent(total, totalExpenses))));
        result.sort(Comparator.comparing(ReportResponse.PaymentTotal::total).reversed());
        return result;
    }

    // One entry for every month from "first" to "last", even months with no data (they show 0)
    private List<ReportResponse.MonthTotal> monthTotals(
            List<Income> incomes, List<Expense> expenses, YearMonth first, YearMonth last) {
        Map<YearMonth, BigDecimal> incomeByMonth = new HashMap<>();
        for (Income i : incomes) {
            incomeByMonth.merge(YearMonth.from(i.getIncomeDate()), i.getAmount(), BigDecimal::add);
        }
        Map<YearMonth, BigDecimal> expenseByMonth = new HashMap<>();
        for (Expense e : expenses) {
            expenseByMonth.merge(YearMonth.from(e.getExpenseDate()), e.getAmount(), BigDecimal::add);
        }

        List<ReportResponse.MonthTotal> result = new ArrayList<>();
        for (YearMonth ym = first; !ym.isAfter(last); ym = ym.plusMonths(1)) {
            result.add(new ReportResponse.MonthTotal(
                    ym.getYear(),
                    ym.getMonthValue(),
                    incomeByMonth.getOrDefault(ym, BigDecimal.ZERO),
                    expenseByMonth.getOrDefault(ym, BigDecimal.ZERO)));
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