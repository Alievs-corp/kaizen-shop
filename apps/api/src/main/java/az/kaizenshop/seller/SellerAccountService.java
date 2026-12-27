package az.kaizenshop.seller;

import az.kaizenshop.analytics.Period;
import az.kaizenshop.audit.AuditService;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.ColumnSort;
import az.kaizenshop.common.Money;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.common.PlainText;
import az.kaizenshop.seller.SellerAccountDtos.PayoutRequest;
import az.kaizenshop.seller.SellerAccountDtos.ProductSales;
import az.kaizenshop.seller.SellerAccountDtos.SellerAccount;
import az.kaizenshop.seller.SellerAccountDtos.SellerStatement;
import az.kaizenshop.seller.SellerAccountDtos.SellerStatistics;
import az.kaizenshop.seller.SellerEntryRepository.PaidOut;
import az.kaizenshop.seller.SellerSaleRepository.Earned;
import jakarta.persistence.criteria.Predicate;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SellerAccountService {

    private static final String ENTITY = "Seller";
    private static final Sort NEWEST = Sort.by(Sort.Order.desc("createdAt"));
    private static final Map<String, String> COLUMNS = Map.of("created", "createdAt", "amount", "amount");

    private final SellerRepository sellers;
    private final SellerSaleRepository sales;
    private final SellerEntryRepository entries;
    private final AuditService audit;
    private final Clock clock;

    public SellerAccountService(
            SellerRepository sellers,
            SellerSaleRepository sales,
            SellerEntryRepository entries,
            AuditService audit,
            Clock clock) {
        this.sellers = sellers;
        this.sales = sales;
        this.entries = entries;
        this.audit = audit;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public SellerAccount account(UUID sellerId) {
        requireSeller(sellerId);
        return accounts(List.of(sellerId)).get(sellerId);
    }

    @Transactional(readOnly = true)
    public Map<UUID, SellerAccount> accounts(Collection<UUID> ids) {
        if (ids.isEmpty()) {
            return Map.of();
        }
        Map<UUID, Earned> earned = sales.sumEarned(ids, Instant.now(clock)).stream()
                .collect(Collectors.toMap(Earned::sellerId, sum -> sum));
        Map<UUID, BigDecimal> paid = entries.sumPaidOut(ids).stream()
                .collect(Collectors.toMap(PaidOut::sellerId, PaidOut::amount));
        Map<UUID, SellerAccount> accounts = new HashMap<>();
        for (UUID id : ids) {
            Earned sum = earned.getOrDefault(id, new Earned(id, Money.zero(), Money.zero(), Money.zero()));
            BigDecimal paidOut = paid.getOrDefault(id, Money.zero());
            BigDecimal share = sum.goods().subtract(sum.commission());
            accounts.put(
                    id,
                    new SellerAccount(
                            Money.of(sum.goods()),
                            Money.of(sum.commission()),
                            Money.of(share),
                            Money.of(share.subtract(sum.ready())),
                            Money.of(sum.ready().subtract(paidOut)),
                            Money.of(paidOut)));
        }
        return accounts;
    }

    @Transactional(readOnly = true)
    public PageResponse<SellerStatement> entries(
            UUID sellerId, String query, SellerEntryKind kind, String sort, Integer page, Integer size) {
        requireSeller(sellerId);
        PageRequest request = PageResponse.request(page, size, ColumnSort.parse(sort, COLUMNS, NEWEST));
        Page<SellerEntry> found = entries.findAll(matching(sellerId, query, kind), request);
        List<UUID> payouts = found.stream()
                .filter(entry -> entry.getKind() == SellerEntryKind.PAYOUT)
                .map(SellerEntry::getId)
                .toList();
        Set<UUID> cancelled = payouts.isEmpty() ? Set.of() : entries.findCancelled(payouts);
        return PageResponse.of(found, entry -> SellerStatement.from(entry, cancelled.contains(entry.getId())));
    }

    @Transactional(readOnly = true)
    public SellerStatistics statistics(UUID sellerId, LocalDate from, LocalDate to) {
        requireSeller(sellerId);
        Period period = Period.of(from, to, clock);
        return SellerStatistics.from(
                period.from(),
                period.to(),
                sales.sumTurnover(sellerId, period.start(), period.end()),
                sales.sumProducts(sellerId, period.start(), period.end()).stream()
                        .map(ProductSales::from)
                        .toList());
    }

    @Transactional
    public SellerAccount payOut(UUID actorId, UUID sellerId, PayoutRequest request) {
        lock(sellerId);
        BigDecimal amount = Money.of(request.amount());
        String key = "payout:" + request.requestId();
        SellerEntry earlier = entries.findByKey(key).orElse(null);
        if (earlier != null) {
            if (!earlier.getSellerId().equals(sellerId) || earlier.getAmount().compareTo(amount.negate()) != 0) {
                throw ApiException.conflict("This request was already used for another payout");
            }
            return account(sellerId);
        }
        BigDecimal available = account(sellerId).available();
        if (amount.compareTo(available) > 0) {
            throw ApiException.invalid(
                    "amount", "Up to " + available.max(Money.zero()).toPlainString() + " can be paid out");
        }
        String note = PlainText.clean(request.note());
        if (note.isEmpty()) {
            throw ApiException.invalid("note", "must not be blank");
        }
        SellerEntry entry = move(SellerEntryKind.PAYOUT, sellerId, amount.negate(), request.requestId(), key, actorId);
        entry.setNote(note);
        audit.record("SELLER_PAYOUT", ENTITY, sellerId, null, SellerStatement.from(entries.saveAndFlush(entry), false));
        return account(sellerId);
    }

    @Transactional
    public SellerAccount cancelPayout(UUID actorId, UUID sellerId, UUID payoutId) {
        lock(sellerId);
        SellerEntry payout = entries.findByIdAndSellerIdAndKind(payoutId, sellerId, SellerEntryKind.PAYOUT)
                .orElseThrow(() -> ApiException.notFound("Payout not found"));
        String key = "payout-cancelled:" + payoutId;
        if (entries.findByKey(key).isEmpty()) {
            SellerEntry entry = move(
                    SellerEntryKind.PAYOUT_CANCELLED, sellerId, payout.getAmount().negate(), payoutId, key, actorId);
            entry.setNote(payout.getNote());
            SellerStatement after = SellerStatement.from(entries.saveAndFlush(entry), false);
            audit.record("SELLER_PAYOUT_CANCEL", ENTITY, sellerId, SellerStatement.from(payout, false), after);
        }
        return account(sellerId);
    }

    private static Specification<SellerEntry> matching(UUID sellerId, String query, SellerEntryKind kind) {
        return (entry, criteria, cb) -> {
            List<Predicate> conditions = new ArrayList<>();
            conditions.add(cb.equal(entry.get("sellerId"), sellerId));
            if (kind != null) {
                conditions.add(cb.equal(entry.get("kind"), kind));
            }
            if (query != null && !query.isBlank()) {
                String number = query.replaceAll("\\D", "");
                conditions.add(
                        number.isEmpty() || number.length() > 18
                                ? cb.disjunction()
                                : cb.equal(entry.get("orderNumber"), Long.valueOf(number)));
            }
            return cb.and(conditions.toArray(Predicate[]::new));
        };
    }

    private static SellerEntry move(
            SellerEntryKind kind, UUID sellerId, BigDecimal amount, UUID reference, String key, UUID actorId) {
        SellerEntry entry = new SellerEntry();
        entry.setKind(kind);
        entry.setSellerId(sellerId);
        entry.setAmount(Money.of(amount));
        entry.setReference(reference);
        entry.setKey(key);
        entry.setActorId(actorId);
        return entry;
    }

    private void lock(UUID sellerId) {
        sellers.lockById(sellerId).orElseThrow(SellerAccountService::missing);
    }

    private void requireSeller(UUID sellerId) {
        if (!sellers.existsById(sellerId)) {
            throw missing();
        }
    }

    private static ApiException missing() {
        return ApiException.notFound("Seller not found");
    }
}
