package az.kaizenshop.activity;

import az.kaizenshop.activity.ActivityDtos.EntryStatus;
import az.kaizenshop.activity.ActivityDtos.GiveawayCard;
import az.kaizenshop.activity.ActivityDtos.GiveawayDetail;
import az.kaizenshop.activity.ActivityDtos.OwnEntry;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.PageResponse;
import jakarta.persistence.EntityManager;
import java.time.Clock;
import java.time.Instant;
import java.util.UUID;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class GiveawayService {

    private static final Sort LATEST = Sort.by(Sort.Order.desc("closesAt"), Sort.Order.asc("id"));
    private static final Sort NEWEST = Sort.by(Sort.Order.desc("createdAt"), Sort.Order.asc("id"));

    private final GiveawayRepository giveaways;
    private final GiveawayEntryRepository entries;
    private final EntityManager entityManager;
    private final Clock clock;

    public GiveawayService(
            GiveawayRepository giveaways, GiveawayEntryRepository entries, EntityManager entityManager, Clock clock) {
        this.giveaways = giveaways;
        this.entries = entries;
        this.entityManager = entityManager;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public PageResponse<GiveawayCard> list(Integer page, Integer size) {
        Instant now = clock.instant();
        return PageResponse.of(
                giveaways.findByActiveTrue(PageResponse.request(page, size, LATEST)),
                giveaway -> GiveawayCard.from(giveaway, now));
    }

    @Transactional(readOnly = true)
    public GiveawayDetail detail(String slug) {
        Giveaway giveaway = visible(slug);
        return new GiveawayDetail(
                GiveawayCard.from(giveaway, clock.instant()), giveaway.getRules().current());
    }

    @Transactional(readOnly = true)
    public EntryStatus status(String slug, UUID userId) {
        return entries.findByGiveawayIdAndUserId(visible(slug).getId(), userId)
                .map(GiveawayService::entered)
                .orElseGet(() -> new EntryStatus(false, null, null));
    }

    @Transactional
    public EntryStatus enter(String slug, UUID userId, String answer) {
        Giveaway giveaway = giveaways.lockById(visible(slug).getId()).orElseThrow(GiveawayService::missing);
        entityManager.refresh(giveaway);
        if (entries.existsByGiveawayIdAndUserId(giveaway.getId(), userId)) {
            throw ApiException.conflict("Already entered");
        }
        if (giveaway.phaseAt(clock.instant()) != GiveawayPhase.OPEN) {
            throw ApiException.conflict("Entries are closed");
        }
        String text = answer == null ? "" : answer.trim();
        if (giveaway.getKind() == GiveawayKind.CONTEST && text.isEmpty()) {
            throw ApiException.invalid("answer", "An answer is required");
        }
        GiveawayEntry entry = new GiveawayEntry();
        entry.setGiveaway(giveaway);
        entry.setUserId(userId);
        entry.setAnswer(giveaway.getKind() == GiveawayKind.CONTEST ? text : "");
        entries.save(entry);
        giveaway.setEntryCount(giveaway.getEntryCount() + 1);
        return entered(entry);
    }

    @Transactional(readOnly = true)
    public PageResponse<OwnEntry> own(UUID userId, Integer page, Integer size) {
        Instant now = clock.instant();
        return PageResponse.of(
                entries.findByUserIdAndGiveawayActiveTrue(userId, PageResponse.request(page, size, NEWEST)),
                entry -> new OwnEntry(
                        entry.getId(),
                        GiveawayCard.from(entry.getGiveaway(), now),
                        entry.getAnswer(),
                        entry.result(),
                        entry.getCreatedAt()));
    }

    private static EntryStatus entered(GiveawayEntry entry) {
        return new EntryStatus(true, entry.getAnswer(), entry.result());
    }

    private Giveaway visible(String slug) {
        return giveaways.findBySlug(slug).filter(Giveaway::isActive).orElseThrow(GiveawayService::missing);
    }

    private static ApiException missing() {
        return ApiException.notFound("Giveaway not found");
    }
}
