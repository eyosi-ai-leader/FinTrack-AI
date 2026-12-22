package com.eyos.fintrack.dto;

import com.eyos.fintrack.entity.PaymentMethod;
import com.eyos.fintrack.entity.Recurrence;
import java.math.BigDecimal;
import java.time.LocalDate;

public record ExpenseResponse(
        Long id,
        String title,
        BigDecimal amount,
        LocalDate expenseDate,
        Long categoryId,
        String categoryName,
        String categoryColor,
        PaymentMethod paymentMethod,
        Recurrence recurrence,
        String notes,
        BigDecimal periodAmount // the part of the amount that belongs to the period asked for
) {}