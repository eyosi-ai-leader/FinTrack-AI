package com.eyos.fintrack.repository;

import com.eyos.fintrack.entity.Expense;
import com.eyos.fintrack.entity.Recurrence;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ExpenseRepository extends JpaRepository<Expense, Long> {

    List<Expense> findByUserIdOrderByExpenseDateDescIdDesc(Long userId);

    List<Expense> findByUserIdAndExpenseDateBetweenOrderByExpenseDateDescIdDesc(
            Long userId, LocalDate from, LocalDate to);

    Optional<Expense> findByIdAndUserId(Long id, Long userId);

    // Repeating expenses that started before a date. They can still belong to later periods.
    List<Expense> findByUserIdAndRecurrenceNotAndExpenseDateBefore(
            Long userId, Recurrence recurrence, LocalDate date);

    // The same two lookups, but for one category (used by budgets)
    List<Expense> findByUserIdAndCategoryIdAndExpenseDateBetween(
            Long userId, Long categoryId, LocalDate from, LocalDate to);

    List<Expense> findByUserIdAndCategoryIdAndRecurrenceNotAndExpenseDateBefore(
            Long userId, Long categoryId, Recurrence recurrence, LocalDate date);
}