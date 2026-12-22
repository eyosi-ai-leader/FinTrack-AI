package com.eyos.fintrack.dto;

import com.eyos.fintrack.entity.BudgetPeriod;
import com.eyos.fintrack.entity.BudgetStatus;
import java.math.BigDecimal;
import java.time.LocalDate;

public record BudgetResponse(
        Long id,
        Long categoryId,
        String categoryName,
        String categoryColor,
        BigDecimal limitAmount,
        BudgetPeriod period,
        int alertThreshold,
        BigDecimal spent,
        BigDecimal remaining,
        BigDecimal percentUsed,
        BudgetStatus status,
        LocalDate periodStart,
        LocalDate periodEnd,
        BigDecimal monthlyLimit // the limit converted to "per month"
) {}