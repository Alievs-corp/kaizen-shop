package az.kaizenshop.seller;

import az.kaizenshop.catalog.Product;
import az.kaizenshop.catalog.ProductFilter;
import az.kaizenshop.catalog.ProductRepository;
import az.kaizenshop.catalog.ProductSpecifications;
import az.kaizenshop.catalog.ProductStatus;
import az.kaizenshop.catalog.StockStatus;
import az.kaizenshop.catalog.admin.AdminProductRequest.ProductState;
import az.kaizenshop.catalog.admin.AdminProductService;
import az.kaizenshop.catalog.admin.AdminProductSort;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.seller.SellerProductDtos.SellerProduct;
import az.kaizenshop.seller.SellerProductDtos.SellerProductRequest;
import az.kaizenshop.seller.SellerProductDtos.SellerProductRow;
import az.kaizenshop.seller.SellerProductDtos.StockRequest;
import java.util.UUID;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SellerProductService {

    private final SellerService sellers;
    private final AdminProductService catalogue;
    private final ProductRepository products;

    public SellerProductService(
            SellerService sellers, AdminProductService catalogue, ProductRepository products) {
        this.sellers = sellers;
        this.catalogue = catalogue;
        this.products = products;
    }

    @Transactional(readOnly = true)
    public PageResponse<SellerProductRow> list(
            UUID ownerId,
            String query,
            ProductStatus status,
            StockStatus stock,
            String sort,
            Integer page,
            Integer size) {
        ProductFilter filter = new ProductFilter(query, null, null, null, null, null, null, null, status);
        Specification<Product> own = ProductSpecifications.soldBy(sellers.idOf(ownerId))
                .and(ProductSpecifications.matching(filter))
                .and(AdminProductSort.parse(sort).ordering());
        if (stock != null) {
            own = own.and(ProductSpecifications.stocked(stock));
        }
        return PageResponse.of(
                products.findAll(own, PageResponse.request(page, size, Sort.unsorted())), SellerProductRow::from);
    }

    @Transactional(readOnly = true)
    public SellerProduct get(UUID ownerId, UUID id) {
        return SellerProduct.from(catalogue.getOwned(sellers.idOf(ownerId), id));
    }

    @Transactional
    public SellerProduct create(UUID ownerId, SellerProductRequest request) {
        return SellerProduct.from(catalogue.createOwned(sellers.idOf(ownerId), request.with(ProductState.DRAFT)));
    }

    @Transactional
    public SellerProduct update(UUID ownerId, UUID id, SellerProductRequest request) {
        return SellerProduct.from(catalogue.updateOwned(
                sellers.idOf(ownerId),
                id,
                current -> request.with(new ProductState(current.slug(), current.status(), current.isNew()))));
    }

    @Transactional
    public SellerProduct restock(UUID ownerId, UUID id, StockRequest request) {
        return SellerProduct.from(catalogue.restockOwned(sellers.idOf(ownerId), id, request.variants()));
    }
}
