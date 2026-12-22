package com.eyos.fintrack.repository;

import com.eyos.fintrack.entity.Income;
import com.eyos.fintrack.entity.Recurrence;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface IncomeRepository extends JpaRepository<Income, Long> {

    List<Income> findByUserIdOrderByIncomeDateDescIdDesc(Long userId);

    List<Income> findByUserIdAndIncomeDateBetweenOrderByIncomeDateDescIdDesc(
            Long userId, LocalDate from, LocalDate to);

    // Repeating income that started before a date. It can still belong to later periods.
    List<Income> findByUserIdAndRecurrenceNotAndIncomeDateBefore(
            Long userId, Recurrence recurrence, LocalDate date);

    // Looks up by id AND owner, so one user can never touch another user's record
    Optional<Income> findByIdAndUserId(Long id, Long userId);
}