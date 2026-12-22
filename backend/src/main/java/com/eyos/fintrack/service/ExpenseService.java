package com.eyos.fintrack.service;

import com.eyos.fintrack.dto.ExpenseRequest;
import com.eyos.fintrack.dto.ExpenseResponse;
import com.eyos.fintrack.entity.Category;
import com.eyos.fintrack.entity.Expense;
import com.eyos.fintrack.entity.Recurrence;
import com.eyos.fintrack.exception.ResourceNotFoundException;
import com.eyos.fintrack.repository.CategoryRepository;
import com.eyos.fintrack.repository.ExpenseRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ExpenseService {

    private static final String FALLBACK_NAME = "Other";
    private static final String FALLBACK_COLOR = "#9AA7B8";

    private final ExpenseRepository expenseRepository;
    private final CategoryRepository categoryRepository;

    public ExpenseService(ExpenseRepository expenseRepository, CategoryRepository categoryRepository) {
        this.expenseRepository = expenseRepository;
        this.categoryRepository = categoryRepository;
    }

    @Transactional(readOnly = true)
    public List<ExpenseResponse> list(Long userId, LocalDate from, LocalDate to) {
        boolean hasRange = from != null && to != null;
        List<Expense> rows;
        if (hasRange) {
            rows = new ArrayList<>(expenseRepository
                    .findByUserIdAndExpenseDateBetweenOrderByExpenseDateDescIdDesc(userId, from, to));
            // Repeating expenses that started earlier still belong to this period
            rows.addAll(expenseRepository
                    .findByUserIdAndRecurrenceNotAndExpenseDateBefore(userId, Recurrence.NONE, from));
            rows.sort(Comparator.comparing(Expense::getExpenseDate).thenComparing(Expense::getId).reversed());
        } else {
            rows = expenseRepository.findByUserIdOrderByExpenseDateDescIdDesc(userId);
        }
        Map<Long, Category> categories = categoriesFor(userId);
        return rows.stream()
                .map(e -> toResponse(e, categories, hasRange
                        ? RecurrenceCalculator.amountInRange(
                                e.getAmount(), e.getRecurrence(), e.getExpenseDate(), from, to)
                        : e.getAmount()))
                .toList();
    }

    @Transactional(readOnly = true)
    public ExpenseResponse get(Long userId, Long id) {
        return toResponse(findOwned(userId, id), categoriesFor(userId));
    }

    @Transactional
    public ExpenseResponse create(Long userId, ExpenseRequest request) {
        Map<Long, Category> categories = categoriesFor(userId);
        Expense expense = new Expense();
        expense.setUserId(userId);
        apply(expense, request, categories);
        return toResponse(expenseRepository.save(expense), categories);
    }

    @Transactional
    public ExpenseResponse update(Long userId, Long id, ExpenseRequest request) {
        Map<Long, Category> categories = categoriesFor(userId);
        Expense expense = findOwned(userId, id);
        apply(expense, request, categories);
        return toResponse(expenseRepository.save(expense), categories);
    }

    @Transactional
    public void delete(Long userId, Long id) {
        expenseRepository.delete(findOwned(userId, id));
    }

    private Expense findOwned(Long userId, Long id) {
        return expenseRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Expense not found"));
    }

    // Categories this user is allowed to use, by id
    private Map<Long, Category> categoriesFor(Long userId) {
        Map<Long, Category> map = new HashMap<>();
        for (Category c : categoryRepository.findAvailableForUser(userId)) {
            map.put(c.getId(), c);
        }
        return map;
    }

    private void apply(Expense expense, ExpenseRequest r, Map<Long, Category> categories) {
        if (!categories.containsKey(r.categoryId())) {
            throw new ResourceNotFoundException("Category not found");
        }
        expense.setTitle(r.title().trim());
        expense.setAmount(r.amount());
        expense.setExpenseDate(r.expenseDate());
        expense.setCategoryId(r.categoryId());
        expense.setPaymentMethod(r.paymentMethod());
        expense.setRecurrence(r.recurrence() == null ? Recurrence.NONE : r.recurrence());
        String notes = r.notes();
        expense.setNotes(notes == null || notes.isBlank() ? null : notes.trim());
    }

    // For a single record (get / create / update) the period amount is just the amount
    private ExpenseResponse toResponse(Expense e, Map<Long, Category> categories) {
        return toResponse(e, categories, e.getAmount());
    }

    private ExpenseResponse toResponse(Expense e, Map<Long, Category> categories, BigDecimal periodAmount) {
        Category c = categories.get(e.getCategoryId());
        return new ExpenseResponse(
                e.getId(),
                e.getTitle(),
                e.getAmount(),
                e.getExpenseDate(),
                e.getCategoryId(),
                c == null ? FALLBACK_NAME : c.getName(),
                c == null ? FALLBACK_COLOR : c.getColor(),
                e.getPaymentMethod(),
                e.getRecurrence(),
                e.getNotes(),
                periodAmount);
    }
}