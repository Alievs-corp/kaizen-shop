package az.kaizenshop.activity.admin;

import az.kaizenshop.activity.Giveaway;
import az.kaizenshop.activity.GiveawayDraw;
import az.kaizenshop.activity.GiveawayDrawRepository;
import az.kaizenshop.activity.GiveawayEntry;
import az.kaizenshop.activity.GiveawayEntryRepository;
import az.kaizenshop.activity.GiveawayKind;
import az.kaizenshop.activity.GiveawayPhase;
import az.kaizenshop.activity.GiveawayRepository;
import az.kaizenshop.audit.AuditService;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.security.CurrentUser;
import az.kaizenshop.user.UserContact;
import az.kaizenshop.user.UserService;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminGiveawayService {

    private static final String ENTITY = "Giveaway";

    private final GiveawayRepository giveaways;
    private final GiveawayEntryRepository entries;
    private final GiveawayDrawRepository draws;
    private final UserService users;
    private final AuditService audit;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();

    public AdminGiveawayService(
            GiveawayRepository giveaways,
            GiveawayEntryRepository entries,
            GiveawayDrawRepository draws,
            UserService users,
            AuditService audit,
            Clock clock) {
        this.giveaways = giveaways;
        this.entries = entries;
        this.draws = draws;
        this.users = users;
        this.audit = audit;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<AdminGiveaway> list() {
        return giveaways.findAllByOrderByClosesAtDescSlugAsc().stream()
                .map(AdminGiveaway::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public AdminGiveawayEntries entries(UUID id) {
        if (!giveaways.existsById(id)) {
            throw missing();
        }
        List<GiveawayEntry> found = entries.findByGiveawayIdOrderByCreatedAtAscIdAsc(id);
        AdminDraw draw = draws.findByGiveawayId(id)
                .map(record -> AdminDraw.from(record, winners(found)))
                .orElse(null);
        return new AdminGiveawayEntries(participants(found), draw);
    }

    @Transactional
    public AdminGiveaway create(AdminGiveawayRequest request) {
        Giveaway giveaway = new Giveaway();
        apply(giveaway, request);
        AdminGiveaway after = AdminGiveaway.from(giveaways.saveAndFlush(giveaway));
        audit.record("GIVEAWAY_CREATE", ENTITY, after.id(), null, after);
        return after;
    }

    @Transactional
    public AdminGiveaway update(UUID id, AdminGiveawayRequest request) {
        Giveaway giveaway = lock(id);
        if (giveaway.getDrawnAt() != null) {
            throw ApiException.conflict("Winners are already drawn");
        }
        AdminGiveaway before = AdminGiveaway.from(giveaway);
        if (giveaway.getEntryCount() > 0 && giveaway.getKind() != request.kind()) {
            throw ApiException.invalid("kind", "Must not change after the first entry");
        }
        apply(giveaway, request);
        giveaways.flush();
        AdminGiveaway after = AdminGiveaway.from(giveaway);
        audit.record("GIVEAWAY_UPDATE", ENTITY, id, before, after);
        return after;
    }

    @Transactional
    public void delete(UUID id) {
        Giveaway giveaway = lock(id);
        if (entries.existsByGiveawayId(id)) {
            throw ApiException.conflict("Giveaway has entries");
        }
        AdminGiveaway before = AdminGiveaway.from(giveaway);
        giveaways.delete(giveaway);
        giveaways.flush();
        audit.record("GIVEAWAY_DELETE", ENTITY, id, before, null);
    }

    @Transactional
    public AdminGiveawayEntries draw(UUID id, AdminDrawRequest request) {
        Giveaway giveaway = lock(id);
        if (giveaway.getDrawnAt() != null) {
            throw ApiException.conflict("Winners are already drawn");
        }
        Instant now = clock.instant();
        if (giveaway.phaseAt(now) != GiveawayPhase.CLOSED) {
            throw ApiException.conflict("Entries are still open");
        }
        List<GiveawayEntry> found = entries.findByGiveawayIdOrderByCreatedAtAscIdAsc(id);
        if (found.isEmpty()) {
            throw ApiException.conflict("There are no entries");
        }
        List<UUID> entryIds = found.stream().map(GiveawayEntry::getId).toList();
        String seed = giveaway.getKind() == GiveawayKind.GIVEAWAY ? DrawMath.newSeed(random) : null;
        Set<UUID> winners = seed == null
                ? chosen(request, entryIds, giveaway.getWinnerCount())
                : Set.copyOf(DrawMath.winners(seed, entryIds, giveaway.getWinnerCount()));

        found.forEach(entry -> entry.setWon(winners.contains(entry.getId())));
        giveaway.setDrawnAt(now);
        GiveawayDraw record = new GiveawayDraw();
        record.setGiveawayId(id);
        record.setActorId(CurrentUser.id());
        record.setSeed(seed);
        record.setEntryCount(entryIds.size());
        record.setEntriesDigest(DrawMath.digest(entryIds));
        AdminDraw view = AdminDraw.from(draws.saveAndFlush(record), winners(found));
        audit.record("GIVEAWAY_DRAW", ENTITY, id, null, view);
        return new AdminGiveawayEntries(participants(found), view);
    }

    private static Set<UUID> chosen(AdminDrawRequest request, List<UUID> entryIds, int limit) {
        if (request.entryIds() == null || request.entryIds().isEmpty()) {
            throw ApiException.invalid("entryIds", "Choose the winners");
        }
        Set<UUID> chosen = Set.copyOf(request.entryIds());
        if (chosen.size() > limit) {
            throw ApiException.invalid("entryIds", "Too many winners");
        }
        if (!Set.copyOf(entryIds).containsAll(chosen)) {
            throw ApiException.invalid("entryIds", "Entry not found");
        }
        return chosen;
    }

    private static List<UUID> winners(List<GiveawayEntry> found) {
        return found.stream()
                .filter(GiveawayEntry::isWon)
                .map(GiveawayEntry::getId)
                .toList();
    }

    private List<AdminParticipant> participants(List<GiveawayEntry> found) {
        Map<UUID, UserContact> contacts =
                users.contactsOf(found.stream().map(GiveawayEntry::getUserId).toList());
        return found.stream()
                .map(entry -> AdminParticipant.from(entry, contacts.get(entry.getUserId())))
                .toList();
    }

    private void apply(Giveaway giveaway, AdminGiveawayRequest request) {
        if (!request.closesAt().isAfter(request.opensAt())) {
            throw ApiException.invalid("closesAt", "Must be after the start");
        }
        giveaway.setSlug(ActivityTexts.slugFor(
                request.slug(), request.title().az(), slug -> taken(slug, giveaway.getId())));
        giveaway.setKind(request.kind());
        giveaway.setTitle(request.title().toText());
        giveaway.setPrize(request.prize().toText());
        giveaway.setRules(request.rules().toText());
        giveaway.setAccent(request.accent());
        giveaway.setImageUrl(request.imageUrl());
        giveaway.setOpensAt(request.opensAt());
        giveaway.setClosesAt(request.closesAt());
        giveaway.setWinnerCount(request.winnerCount());
        giveaway.setActive(request.active());
    }

    private boolean taken(String slug, UUID id) {
        return giveaways.findBySlug(slug).filter(other -> !other.getId().equals(id)).isPresent();
    }

    private Giveaway lock(UUID id) {
        return giveaways.lockById(id).orElseThrow(AdminGiveawayService::missing);
    }

    private static ApiException missing() {
        return ApiException.notFound("Giveaway not found");
    }
}
