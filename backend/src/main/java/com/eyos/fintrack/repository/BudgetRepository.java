package com.eyos.fintrack.repository;

import com.eyos.fintrack.entity.Budget;
import com.eyos.fintrack.entity.BudgetPeriod;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface BudgetRepository extends JpaRepository<Budget, Long> {

    List<Budget> findByUserIdOrderByIdAsc(Long userId);

    Optional<Budget> findByIdAndUserId(Long id, Long userId);

    Optional<Budget> findByUserIdAndCategoryIdAndPeriod(Long userId, Long categoryId, BudgetPeriod period);

    // Total spent in one category between two dates. Returns null when there are no expenses.
    @Query("select sum(e.amount) from Expense e "
            + "where e.userId = :userId and e.categoryId = :categoryId "
            + "and e.expenseDate between :startDate and :endDate")
    BigDecimal sumSpent(@Param("userId") Long userId,
                        @Param("categoryId") Long categoryId,
                        @Param("startDate") LocalDate startDate,
                        @Param("endDate") LocalDate endDate);
}