package com.eyos.fintrack.dto;

import com.eyos.fintrack.entity.PaymentMethod;
import com.eyos.fintrack.entity.Recurrence;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

public record ExpenseRequest(

        @NotBlank(message = "Title is required")
        @Size(max = 100, message = "Title must be at most 100 characters")
        String title,

        @NotNull(message = "Amount is required")
        @DecimalMin(value = "0.01", message = "Amount must be greater than 0")
        @Digits(integer = 10, fraction = 2, message = "Amount can have at most 2 decimal places")
        BigDecimal amount,

        @NotNull(message = "Date is required")
        LocalDate expenseDate,

        @NotNull(message = "Category is required")
        Long categoryId,

        @NotNull(message = "Payment method is required")
        PaymentMethod paymentMethod,

        // Optional. If missing, it is saved as NONE.
        Recurrence recurrence,

        @Size(max = 255, message = "Notes must be at most 255 characters")
        String notes
) {}