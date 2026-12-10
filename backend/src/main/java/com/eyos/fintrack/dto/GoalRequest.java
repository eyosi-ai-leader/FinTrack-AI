package com.eyos.fintrack.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

public record GoalRequest(

        @NotBlank(message = "Goal name is required")
        @Size(max = 100, message = "Name can be at most 100 characters")
        String name,

        // Optional emoji, for example "🎯"
        @Size(max = 16, message = "Icon is too long")
        String icon,

        @NotNull(message = "Target amount is required")
        @DecimalMin(value = "0.01", message = "Target must be greater than 0")
        @Digits(integer = 10, fraction = 2, message = "Target can have at most 2 decimal places")
        BigDecimal targetAmount,

        // Optional deadline
        LocalDate targetDate
) {}