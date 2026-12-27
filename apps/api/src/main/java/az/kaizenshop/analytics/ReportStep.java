package az.kaizenshop.analytics;

import java.time.LocalDate;

public enum ReportStep {
    DAY,
    MONTH;

    LocalDate startOf(LocalDate day) {
        return this == DAY ? day : day.withDayOfMonth(1);
    }

    LocalDate next(LocalDate start) {
        return this == DAY ? start.plusDays(1) : start.plusMonths(1);
    }
}
