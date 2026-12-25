package az.kaizenshop.catalog;

import az.kaizenshop.catalog.CatalogDtos.CategoryResponse;
import az.kaizenshop.catalog.CatalogDtos.FranchiseResponse;
import az.kaizenshop.catalog.CatalogDtos.ProductDetail;
import az.kaizenshop.catalog.CatalogDtos.ProductSummary;
import az.kaizenshop.catalog.CatalogDtos.Suggestions;
import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.common.PageResponse;
import java.util.List;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class CatalogController {

    private final CatalogService catalog;

    public CatalogController(CatalogService catalog) {
        this.catalog = catalog;
    }

    @GetMapping("/categories")
    public ApiResponse<List<CategoryResponse>> categories() {
        return ApiResponse.ok(catalog.categories());
    }

    @GetMapping("/franchises")
    public ApiResponse<List<FranchiseResponse>> franchises() {
        return ApiResponse.ok(catalog.franchises());
    }

    @GetMapping("/products")
    public ApiResponse<PageResponse<ProductSummary>> products(@ParameterObject ProductSearch search) {
        return ApiResponse.ok(catalog.search(search));
    }

    @GetMapping("/search/suggestions")
    public ApiResponse<Suggestions> suggestions(@RequestParam(required = false) String q) {
        return ApiResponse.ok(catalog.suggestions(q));
    }

    @GetMapping("/products/{slug}")
    public ApiResponse<ProductDetail> product(@PathVariable String slug) {
        return ApiResponse.ok(catalog.product(slug));
    }

    @GetMapping("/products/{slug}/similar")
    public ApiResponse<List<ProductSummary>> similar(
            @PathVariable String slug, @RequestParam(required = false) Integer limit) {
        return ApiResponse.ok(catalog.similar(slug, limit));
    }
}
