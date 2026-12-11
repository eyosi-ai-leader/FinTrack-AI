package com.eyos.fintrack.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

// The answer of GET /api/dashboard: everything the overview page shows, for the current month
public record DashboardResponse(
        int year,
        int month,                       // 1-12
        BigDecimal income,
        BigDecimal expenses,
        BigDecimal net,
        BigDecimal previousIncome,
        BigDecimal previousExpenses,
        BigDecimal savingsRate,          // percent, null when there is no income this month
        List<ReportResponse.CategoryTotal> topCategories,
        List<ReportResponse.MonthTotal> months,   // the last 6 months, oldest first
        List<RecentItem> recent,
        int budgetCount,
        List<BudgetResponse> budgetAlerts,        // budgets that are close to or over the limit
        int goalCount,
        int goalsCompleted,
        BigDecimal goalsSaved,
        BigDecimal goalsTarget,
        List<GoalResponse> topGoals               // unfinished goals, closest to done first
) {

    // type is "INCOME" or "EXPENSE"; color is the category color (null for income)
    public record RecentItem(String type, String title, BigDecimal amount, LocalDate date, String color) {}
}