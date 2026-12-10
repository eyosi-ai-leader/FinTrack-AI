package com.eyos.fintrack.dto;

import com.eyos.fintrack.entity.GoalStatus;
import java.math.BigDecimal;
import java.time.LocalDate;

public record GoalResponse(
        Long id,
        String name,
        String icon,
        BigDecimal targetAmount,
        BigDecimal savedAmount,
        BigDecimal remaining,
        BigDecimal percentSaved,
        LocalDate targetDate,
        Long daysLeft,
        BigDecimal monthlyNeeded,
        GoalStatus status
) {}