package az.kaizenshop.wishlist;

import az.kaizenshop.audit.AuditService;
import az.kaizenshop.catalog.CatalogDtos.ProductRef;
import az.kaizenshop.catalog.CatalogService;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.ColumnSort;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.notification.NotificationKind;
import az.kaizenshop.notification.NotificationService;
import az.kaizenshop.user.UserService;
import az.kaizenshop.wishlist.WishlistDtos.AdminProductRequestRow;
import az.kaizenshop.wishlist.WishlistDtos.ProductRequestStatusChange;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminProductRequestService {

    private static final Sort MOST_WANTED = Sort.by(Sort.Order.desc("voteCount"), Sort.Order.desc("createdAt"));
    private static final Map<String, String> COLUMNS =
            Map.of("votes", "voteCount", "created", "createdAt", "name", "nameKey", "status", "status");

    private final ProductRequestRepository requests;
    private final ProductRequestVoteRepository votes;
    private final CatalogService catalog;
    private final UserService users;
    private final NotificationService notifications;
    private final AuditService audit;

    public AdminProductRequestService(
            ProductRequestRepository requests,
            ProductRequestVoteRepository votes,
            CatalogService catalog,
            UserService users,
            NotificationService notifications,
            AuditService audit) {
        this.requests = requests;
        this.votes = votes;
        this.catalog = catalog;
        this.users = users;
        this.notifications = notifications;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminProductRequestRow> list(
            String query, ProductRequestStatus status, String sort, Integer page, Integer size) {
        Page<ProductRequest> found = requests.findAll(
                ProductRequestService.matching(query, status),
                PageResponse.request(page, size, ColumnSort.parse(sort, COLUMNS, MOST_WANTED)));
        Map<UUID, String> names =
                users.namesOf(found.stream().map(ProductRequest::getAuthorId).collect(Collectors.toSet()));
        Map<UUID, ProductRef> products = catalog.productRefs(ProductRequestService.productIds(found));
        return PageResponse.of(found, request -> AdminProductRequestRow.from(
                request,
                names.get(request.getAuthorId()),
                request.getProductId() == null ? null : products.get(request.getProductId())));
    }

    @Transactional
    public AdminProductRequestRow changeStatus(UUID id, ProductRequestStatusChange change) {
        ProductRequest request =
                requests.lockById(id).orElseThrow(() -> ApiException.notFound("Request not found"));
        if (change.status() == ProductRequestStatus.PENDING) {
            throw ApiException.invalid("status", "A request cannot return to the queue");
        }
        if (request.getStatus() == ProductRequestStatus.FULFILLED) {
            throw ApiException.conflict("Voters were already told about this product");
        }
        AdminProductRequestRow before = row(request);
        request.setStatus(change.status());
        if (change.status() == ProductRequestStatus.FULFILLED) {
            fulfil(request, change.productId());
        }
        requests.flush();
        AdminProductRequestRow after = row(request);
        audit.record("PRODUCT_REQUEST_STATUS", "ProductRequest", id, before, after);
        return after;
    }

    private void fulfil(ProductRequest request, UUID productId) {
        if (productId == null || !catalog.isActive(productId)) {
            throw ApiException.invalid("productId", "Choose a product that is on sale");
        }
        request.setProductId(productId);
        notifications.send(votes.findVoters(request.getId()), NotificationKind.REQUEST_FULFILLED, productId);
    }

    private AdminProductRequestRow row(ProductRequest request) {
        UUID productId = request.getProductId();
        return AdminProductRequestRow.from(
                request,
                users.namesOf(Set.of(request.getAuthorId())).get(request.getAuthorId()),
                productId == null ? null : catalog.productRefs(Set.of(productId)).get(productId));
    }
}
