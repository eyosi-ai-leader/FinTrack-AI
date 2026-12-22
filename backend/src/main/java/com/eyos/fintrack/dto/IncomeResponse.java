package com.eyos.fintrack.dto;

import com.eyos.fintrack.entity.PaymentMethod;
import com.eyos.fintrack.entity.Recurrence;
import java.math.BigDecimal;
import java.time.LocalDate;

public record IncomeResponse(
        Long id,
        String source,
        BigDecimal amount,
        LocalDate incomeDate,
        PaymentMethod paymentMethod,
        Recurrence recurrence,
        String notes,
        BigDecimal periodAmount // the part of the amount that belongs to the period asked for
) {}