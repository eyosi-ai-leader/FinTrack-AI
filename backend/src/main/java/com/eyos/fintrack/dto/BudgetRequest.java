package com.eyos.fintrack.dto;

import com.eyos.fintrack.entity.BudgetPeriod;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public record BudgetRequest(

        @NotNull(message = "Category is required")
        Long categoryId,

        @NotNull(message = "Limit is required")
        @DecimalMin(value = "0.01", message = "Limit must be greater than 0")
        @Digits(integer = 10, fraction = 2, message = "Limit can have at most 2 decimal places")
        BigDecimal limitAmount,

        @NotNull(message = "Period is required")
        BudgetPeriod period,

        // Optional. If missing, it is saved as 80.
        @Min(value = 1, message = "Alert must be between 1 and 100")
        @Max(value = 100, message = "Alert must be between 1 and 100")
        Integer alertThreshold
) {}