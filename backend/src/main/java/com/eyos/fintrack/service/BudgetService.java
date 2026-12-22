package com.eyos.fintrack.service;

import com.eyos.fintrack.dto.BudgetRequest;
import com.eyos.fintrack.dto.BudgetResponse;
import com.eyos.fintrack.entity.Budget;
import com.eyos.fintrack.entity.BudgetPeriod;
import com.eyos.fintrack.entity.BudgetStatus;
import com.eyos.fintrack.entity.Category;
import com.eyos.fintrack.entity.Expense;
import com.eyos.fintrack.entity.Recurrence;
import com.eyos.fintrack.exception.ConflictException;
import com.eyos.fintrack.exception.ResourceNotFoundException;
import com.eyos.fintrack.repository.BudgetRepository;
import com.eyos.fintrack.repository.CategoryRepository;
import com.eyos.fintrack.repository.ExpenseRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BudgetService {

    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);
    private static final int DEFAULT_ALERT = 80;

    private final BudgetRepository budgetRepository;
    private final CategoryRepository categoryRepository;
    private final ExpenseRepository expenseRepository;

    public BudgetService(BudgetRepository budgetRepository,
                         CategoryRepository categoryRepository,
                         ExpenseRepository expenseRepository) {
        this.budgetRepository = budgetRepository;
        this.categoryRepository = categoryRepository;
        this.expenseRepository = expenseRepository;
    }

    @Transactional(readOnly = true)
    public List<BudgetResponse> list(Long userId) {
        Map<Long, Category> categories = categoriesFor(userId);
        LocalDate today = LocalDate.now();
        return budgetRepository.findByUserIdOrderByIdAsc(userId).stream()
                .map(b -> toResponse(b, categories, today))
                .toList();
    }

    @Transactional
    public BudgetResponse create(Long userId, BudgetRequest request) {
        Map<Long, Category> categories = categoriesFor(userId);
        checkCategory(categories, request.categoryId());
        ensureUnique(userId, request.categoryId(), request.period(), null);

        Budget budget = new Budget();
        budget.setUserId(userId);
        apply(budget, request);
        return toResponse(budgetRepository.save(budget), categories, LocalDate.now());
    }

    @Transactional
    public BudgetResponse update(Long userId, Long id, BudgetRequest request) {
        Map<Long, Category> categories = categoriesFor(userId);
        checkCategory(categories, request.categoryId());
        Budget budget = findOwned(userId, id);
        ensureUnique(userId, request.categoryId(), request.period(), id);

        apply(budget, request);
        return toResponse(budgetRepository.save(budget), categories, LocalDate.now());
    }

    @Transactional
    public void delete(Long userId, Long id) {
        budgetRepository.delete(findOwned(userId, id));
    }

    private Budget findOwned(Long userId, Long id) {
        return budgetRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Budget not found"));
    }

    private Map<Long, Category> categoriesFor(Long userId) {
        Map<Long, Category> map = new HashMap<>();
        for (Category c : categoryRepository.findAvailableForUser(userId)) {
            map.put(c.getId(), c);
        }
        return map;
    }

    private void checkCategory(Map<Long, Category> categories, Long categoryId) {
        if (!categories.containsKey(categoryId)) {
            throw new ResourceNotFoundException("Category not found");
        }
    }

    // One budget per category per period
    private void ensureUnique(Long userId, Long categoryId, BudgetPeriod period, Long ignoreId) {
        budgetRepository.findByUserIdAndCategoryIdAndPeriod(userId, categoryId, period)
                .filter(existing -> !existing.getId().equals(ignoreId))
                .ifPresent(existing -> {
                    throw new ConflictException(
                            "You already have a " + period.name().toLowerCase() + " budget for this category");
                });
    }

    private void apply(Budget budget, BudgetRequest r) {
        budget.setCategoryId(r.categoryId());
        budget.setLimitAmount(r.limitAmount());
        budget.setPeriod(r.period());
        budget.setAlertThreshold(r.alertThreshold() == null ? DEFAULT_ALERT : r.alertThreshold());
    }

    private BudgetResponse toResponse(Budget b, Map<Long, Category> categories, LocalDate today) {
        LocalDate start = periodStart(b.getPeriod(), today);
        LocalDate end = periodEnd(b.getPeriod(), today);

        BigDecimal spent = spentInPeriod(b.getUserId(), b.getCategoryId(), start, end);

        BigDecimal limit = b.getLimitAmount();
        BigDecimal percent = spent.multiply(HUNDRED).divide(limit, 1, RoundingMode.HALF_UP);

        BudgetStatus status;
        if (spent.compareTo(limit) > 0) {
            status = BudgetStatus.EXCEEDED;
        } else if (percent.compareTo(BigDecimal.valueOf(b.getAlertThreshold())) >= 0) {
            status = BudgetStatus.APPROACHING_LIMIT;
        } else {
            status = BudgetStatus.ON_TRACK;
        }

        Category c = categories.get(b.getCategoryId());
        return new BudgetResponse(
                b.getId(),
                b.getCategoryId(),
                c == null ? "Other" : c.getName(),
                c == null ? "#9AA7B8" : c.getColor(),
                limit,
                b.getPeriod(),
                b.getAlertThreshold(),
                spent,
                limit.subtract(spent),
                percent,
                status,
                start,
                end,
                RecurrenceCalculator.budgetPerMonth(limit, b.getPeriod()));
    }

    // What was spent in one category during the period. Repeating expenses (daily, weekly,
    // monthly, yearly) are converted to the part that belongs to this period.
    private BigDecimal spentInPeriod(Long userId, Long categoryId, LocalDate start, LocalDate end) {
        List<Expense> rows = new ArrayList<>(
                expenseRepository.findByUserIdAndCategoryIdAndExpenseDateBetween(userId, categoryId, start, end));
        rows.addAll(expenseRepository.findByUserIdAndCategoryIdAndRecurrenceNotAndExpenseDateBefore(
                userId, categoryId, Recurrence.NONE, start));

        BigDecimal total = BigDecimal.ZERO;
        for (Expense e : rows) {
            total = total.add(RecurrenceCalculator.amountInRange(
                    e.getAmount(), e.getRecurrence(), e.getExpenseDate(), start, end));
        }
        return total;
    }

    // The current week (Monday to Sunday), month or year
    private LocalDate periodStart(BudgetPeriod period, LocalDate today) {
        return switch (period) {
            case WEEKLY -> today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
            case MONTHLY -> today.withDayOfMonth(1);
            case YEARLY -> today.withDayOfYear(1);
        };
    }

    private LocalDate periodEnd(BudgetPeriod period, LocalDate today) {
        return switch (period) {
            case WEEKLY -> today.with(TemporalAdjusters.nextOrSame(DayOfWeek.SUNDAY));
            case MONTHLY -> today.with(TemporalAdjusters.lastDayOfMonth());
            case YEARLY -> today.with(TemporalAdjusters.lastDayOfYear());
        };
    }
}