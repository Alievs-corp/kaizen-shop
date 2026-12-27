package az.kaizenshop.analytics;

import az.kaizenshop.common.ApiException;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.stream.Stream;

public record Period(LocalDate from, LocalDate to) {

    static final ZoneId SHOP = ZoneId.of("Asia/Baku");
    private static final int DEFAULT_DAYS = 30;
    private static final int MAX_DAYS = 366;
    private static final int MAX_DAILY = 62;

    public static Period of(LocalDate from, LocalDate to, Clock clock) {
        LocalDate end = to == null ? LocalDate.now(clock.withZone(SHOP)) : to;
        LocalDate start = from == null ? end.minusDays(DEFAULT_DAYS - 1L) : from;
        if (start.isAfter(end)) {
            throw ApiException.invalid("from", "Must not be after the last day");
        }
        if (start.plusDays(MAX_DAYS).isBefore(end.plusDays(1))) {
            throw ApiException.invalid("from", "A report covers up to " + MAX_DAYS + " days");
        }
        return new Period(start, end);
    }

    public Instant start() {
        return from.atStartOfDay(SHOP).toInstant();
    }

    public Instant end() {
        return to.plusDays(1).atStartOfDay(SHOP).toInstant();
    }

    ReportStep step() {
        return ChronoUnit.DAYS.between(from, to) < MAX_DAILY ? ReportStep.DAY : ReportStep.MONTH;
    }

    LocalDate bucket(Instant at) {
        return step().startOf(at.atZone(SHOP).toLocalDate());
    }

    List<LocalDate> buckets() {
        ReportStep step = step();
        return Stream.iterate(step.startOf(from), day -> !day.isAfter(to), step::next).toList();
    }
}
