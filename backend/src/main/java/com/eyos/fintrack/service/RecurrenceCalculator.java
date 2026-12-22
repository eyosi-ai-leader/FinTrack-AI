package com.eyos.fintrack.service;

import com.eyos.fintrack.entity.BudgetPeriod;
import com.eyos.fintrack.entity.Recurrence;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.temporal.ChronoUnit;

// Turns a repeating amount (daily, weekly, monthly, yearly) into the amount that belongs
// to any period you ask about.
//
// Rules:
//  - One-time records count only in the period that contains their date.
//  - Repeating records count in every month from their start date onwards.
//  - Every month is first converted to its "monthly amount":
//        DAILY   = amount x days in that month
//        WEEKLY  = amount x 52 / 12
//        MONTHLY = amount
//        YEARLY  = amount / 12
//  - If the period is only part of a month, that monthly amount is shared by days
//    (a weekly amount is simply 1/7 of the amount for each day).
//  - DAILY and WEEKLY records start counting on their exact start date.
//    MONTHLY and YEARLY records count for the whole month they started in.
public final class RecurrenceCalculator {

    private static final BigDecimal TWELVE = BigDecimal.valueOf(12);
    private static final BigDecimal WEEKS_PER_YEAR = BigDecimal.valueOf(52);
    private static final int PRECISION = 10;

    private RecurrenceCalculator() {
    }

    // The amount of one full calendar month for a repeating record
    public static BigDecimal monthlyAmount(BigDecimal amount, Recurrence recurrence, YearMonth month) {
        if (recurrence == null) {
            return amount;
        }
        return switch (recurrence) {
            case DAILY -> amount.multiply(BigDecimal.valueOf(month.lengthOfMonth()));
            case WEEKLY -> amount.multiply(WEEKS_PER_YEAR).divide(TWELVE, PRECISION, RoundingMode.HALF_UP);
            case YEARLY -> amount.divide(TWELVE, PRECISION, RoundingMode.HALF_UP);
            case NONE, MONTHLY -> amount;
        };
    }

    // A budget limit written for its own period, shown as "per month"
    public static BigDecimal budgetPerMonth(BigDecimal limit, BudgetPeriod period) {
        return switch (period) {
            case WEEKLY -> limit.multiply(WEEKS_PER_YEAR).divide(TWELVE, 2, RoundingMode.HALF_UP);
            case YEARLY -> limit.divide(TWELVE, 2, RoundingMode.HALF_UP);
            case MONTHLY -> limit;
        };
    }

    // The part of this record's amount that belongs to the period from..to (both days included)
    public static BigDecimal amountInRange(BigDecimal amount, Recurrence recurrence,
                                           LocalDate startDate, LocalDate from, LocalDate to) {
        if (to.isBefore(from)) {
            return BigDecimal.ZERO;
        }

        // One-time record: all of it, or nothing
        if (recurrence == null || recurrence == Recurrence.NONE) {
            boolean inside = !startDate.isBefore(from) && !startDate.isAfter(to);
            return inside ? amount : BigDecimal.ZERO;
        }

        boolean exactStart = recurrence == Recurrence.DAILY || recurrence == Recurrence.WEEKLY;
        LocalDate activeFrom = exactStart ? startDate : YearMonth.from(startDate).atDay(1);
        LocalDate lo = activeFrom.isAfter(from) ? activeFrom : from;
        if (lo.isAfter(to)) {
            return BigDecimal.ZERO; // has not started yet
        }

        BigDecimal total = BigDecimal.ZERO;
        YearMonth last = YearMonth.from(to);
        for (YearMonth ym = YearMonth.from(lo); !ym.isAfter(last); ym = ym.plusMonths(1)) {
            LocalDate s = lo.isAfter(ym.atDay(1)) ? lo : ym.atDay(1);
            LocalDate e = to.isBefore(ym.atEndOfMonth()) ? to : ym.atEndOfMonth();
            if (s.isAfter(e)) {
                continue;
            }
            long days = ChronoUnit.DAYS.between(s, e) + 1;
            boolean wholeMonth = s.equals(ym.atDay(1)) && e.equals(ym.atEndOfMonth());
            if (wholeMonth) {
                total = total.add(monthlyAmount(amount, recurrence, ym));
            } else if (recurrence == Recurrence.WEEKLY) {
                // part of a month: a weekly amount is 1/7 of the amount for each day
                total = total.add(amount.multiply(BigDecimal.valueOf(days))
                        .divide(BigDecimal.valueOf(7), PRECISION, RoundingMode.HALF_UP));
            } else {
                total = total.add(monthlyAmount(amount, recurrence, ym)
                        .multiply(BigDecimal.valueOf(days))
                        .divide(BigDecimal.valueOf(ym.lengthOfMonth()), PRECISION, RoundingMode.HALF_UP));
            }
        }
        return total.setScale(2, RoundingMode.HALF_UP);
    }
}