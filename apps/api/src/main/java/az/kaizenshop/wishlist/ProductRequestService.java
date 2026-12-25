package az.kaizenshop.wishlist;

import az.kaizenshop.catalog.CatalogDtos.ProductRef;
import az.kaizenshop.catalog.CatalogService;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.ColumnSort;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.common.RateLimiter;
import az.kaizenshop.common.SearchText;
import az.kaizenshop.wishlist.WishlistDtos.NewProductRequest;
import az.kaizenshop.wishlist.WishlistDtos.ProductRequestResponse;
import az.kaizenshop.wishlist.WishlistDtos.VoteResponse;
import jakarta.persistence.criteria.Predicate;
import java.net.URI;
import java.net.URISyntaxException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProductRequestService {

    static final int MAX_REQUESTS_PER_DAY = 5;
    private static final Duration DAY = Duration.ofDays(1);
    private static final Sort MOST_WANTED = Sort.by(Sort.Order.desc("voteCount"), Sort.Order.desc("createdAt"));
    private static final Map<String, String> COLUMNS = Map.of("votes", "voteCount", "created", "createdAt");

    private final ProductRequestRepository requests;
    private final ProductRequestVoteRepository votes;
    private final CatalogService catalog;
    private final RateLimiter rateLimiter;
    private final Clock clock;

    public ProductRequestService(
            ProductRequestRepository requests,
            ProductRequestVoteRepository votes,
            CatalogService catalog,
            RateLimiter rateLimiter,
            Clock clock) {
        this.requests = requests;
        this.votes = votes;
        this.catalog = catalog;
        this.rateLimiter = rateLimiter;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public PageResponse<ProductRequestResponse> popular(
            Optional<UUID> userId, String query, String sort, Integer page, Integer size) {
        return respond(
                requests.findAll(
                        matching(query, ProductRequestStatus.APPROVED),
                        PageResponse.request(page, size, ColumnSort.parse(sort, COLUMNS, MOST_WANTED))),
                userId);
    }

    @Transactional(readOnly = true)
    public PageResponse<ProductRequestResponse> mine(UUID userId, Integer page, Integer size) {
        Sort newest = Sort.by(Sort.Order.desc("createdAt"), Sort.Order.asc("id"));
        return respond(
                requests.findByAuthorId(userId, PageResponse.request(page, size, newest)), Optional.of(userId));
    }

    @Transactional
    public ProductRequestResponse create(UUID userId, NewProductRequest wanted) {
        String key = SearchText.fold(wanted.name());
        if (key.isEmpty()) {
            throw ApiException.invalid("name", "Must contain letters or digits");
        }
        String link = link(wanted.link());
        rateLimiter.check("product-request:" + userId, MAX_REQUESTS_PER_DAY, DAY);
        requests.insertIfAbsent(
                UUID.randomUUID(), userId, wanted.name().strip(), key, link, Instant.now(clock));
        ProductRequest request =
                requests.lockByNameKey(key).orElseThrow(() -> ApiException.conflict("Conflicting update"));
        if (request.getStatus() == ProductRequestStatus.REJECTED) {
            throw ApiException.conflict("This request was declined");
        }
        if (request.getStatus() != ProductRequestStatus.FULFILLED) {
            add(request, userId);
        }
        return respond(request, userId);
    }

    @Transactional
    public VoteResponse vote(UUID userId, UUID requestId, boolean wanted) {
        ProductRequest request = requests.lockById(requestId)
                .filter(found -> found.getStatus() == ProductRequestStatus.APPROVED)
                .orElseThrow(() -> ApiException.notFound("Request not found"));
        if (wanted) {
            add(request, userId);
        } else {
            votes.remove(requestId, userId);
            request.setVoteCount(votes.countByRequestId(requestId));
        }
        return new VoteResponse(wanted, request.getVoteCount());
    }

    static Specification<ProductRequest> matching(String query, ProductRequestStatus status) {
        return (root, criteria, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (query != null && !query.isBlank()) {
                predicates.add(cb.like(root.get("nameKey"), SearchText.contains(query)));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }

    private void add(ProductRequest request, UUID userId) {
        votes.insertIfAbsent(UUID.randomUUID(), request.getId(), userId, Instant.now(clock));
        request.setVoteCount(votes.countByRequestId(request.getId()));
    }

    private ProductRequestResponse respond(ProductRequest request, UUID userId) {
        boolean voted = !votes.findVoted(userId, Set.of(request.getId())).isEmpty();
        return ProductRequestResponse.from(request, voted, product(request));
    }

    private ProductRef product(ProductRequest request) {
        UUID productId = request.getProductId();
        return productId == null ? null : catalog.productRefs(Set.of(productId)).get(productId);
    }

    private PageResponse<ProductRequestResponse> respond(Page<ProductRequest> found, Optional<UUID> userId) {
        Set<UUID> ids = found.stream().map(ProductRequest::getId).collect(Collectors.toSet());
        Set<UUID> voted = userId.isEmpty() || ids.isEmpty() ? Set.of() : votes.findVoted(userId.get(), ids);
        Map<UUID, ProductRef> products = catalog.productRefs(productIds(found));
        return PageResponse.of(found, request -> ProductRequestResponse.from(
                request,
                voted.contains(request.getId()),
                request.getProductId() == null ? null : products.get(request.getProductId())));
    }

    static Set<UUID> productIds(Page<ProductRequest> found) {
        return found.stream().map(ProductRequest::getProductId).filter(Objects::nonNull).collect(Collectors.toSet());
    }

    private static String link(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            URI uri = new URI(value.strip());
            boolean web = "https".equalsIgnoreCase(uri.getScheme()) || "http".equalsIgnoreCase(uri.getScheme());
            if (web && uri.getHost() != null && uri.getUserInfo() == null) {
                return uri.toString();
            }
        } catch (URISyntaxException e) {
            throw ApiException.invalid("link", "Must be a web address");
        }
        throw ApiException.invalid("link", "Must be a web address");
    }
}
