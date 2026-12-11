package com.eyos.fintrack.dto;

import com.eyos.fintrack.entity.PaymentMethod;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

// The answer of GET /api/reports?from=...&to=...
// The small records inside are the pieces of the report.
public record ReportResponse(
        LocalDate from,
        LocalDate to,
        BigDecimal totalIncome,
        BigDecimal totalExpenses,
        BigDecimal net,
        BigDecimal savingsRate,          // percent, null when there is no income
        BigDecimal averageDailySpend,
        TopExpense biggestExpense,       // null when there are no expenses
        List<CategoryTotal> expensesByCategory,
        List<SourceTotal> incomeBySource,
        List<PaymentTotal> paymentMethods,
        List<MonthTotal> months
) {

    public record CategoryTotal(String name, String color, BigDecimal total, BigDecimal percent) {}

    public record SourceTotal(String name, BigDecimal total, BigDecimal percent) {}

    public record PaymentTotal(PaymentMethod method, BigDecimal total, BigDecimal percent) {}

    // month is 1-12
    public record MonthTotal(int year, int month, BigDecimal income, BigDecimal expenses) {}

    public record TopExpense(String title, BigDecimal amount, LocalDate date) {}
}