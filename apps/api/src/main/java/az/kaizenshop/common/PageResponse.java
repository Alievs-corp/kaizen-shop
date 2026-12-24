package az.kaizenshop.common;

import java.util.List;
import java.util.function.Function;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;

public record PageResponse<T>(List<T> content, int page, int size, long totalElements, int totalPages) {

    public static final int DEFAULT_SIZE = 24;
    public static final int MAX_SIZE = 100;
    private static final int MAX_PAGE = 100_000;

    public static <E, T> PageResponse<T> of(Page<E> page, Function<E, T> mapper) {
        return new PageResponse<>(
                page.getContent().stream().map(mapper).toList(),
                page.getNumber(),
                page.getSize(),
                page.getTotalElements(),
                page.getTotalPages());
    }

    public static <T> PageResponse<T> empty(Integer page, Integer size) {
        PageRequest request = request(page, size, Sort.unsorted());
        return new PageResponse<>(List.of(), request.getPageNumber(), request.getPageSize(), 0, 0);
    }

    public static PageRequest request(Integer page, Integer size, Sort sort) {
        int number = page == null ? 0 : Math.clamp(page, 0, MAX_PAGE);
        int length = size == null || size <= 0 ? DEFAULT_SIZE : Math.min(size, MAX_SIZE);
        return PageRequest.of(number, length, sort);
    }
}
