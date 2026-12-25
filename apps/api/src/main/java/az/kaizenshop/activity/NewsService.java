package az.kaizenshop.activity;

import az.kaizenshop.activity.ActivityDtos.NewsCard;
import az.kaizenshop.activity.ActivityDtos.NewsDetail;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.PageResponse;
import java.time.Clock;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class NewsService {

    private static final Sort LATEST = Sort.by(Sort.Order.desc("publishedAt"), Sort.Order.asc("id"));

    private final NewsPostRepository posts;
    private final Clock clock;

    public NewsService(NewsPostRepository posts, Clock clock) {
        this.posts = posts;
        this.clock = clock;
    }

    public PageResponse<NewsCard> list(Integer page, Integer size) {
        return PageResponse.of(
                posts.findByActiveTrueAndPublishedAtLessThanEqual(
                        clock.instant(), PageResponse.request(page, size, LATEST)),
                NewsCard::from);
    }

    public NewsDetail detail(String slug) {
        NewsPost post = posts.findBySlug(slug)
                .filter(found -> found.isActive() && !found.getPublishedAt().isAfter(clock.instant()))
                .orElseThrow(() -> ApiException.notFound("News post not found"));
        return new NewsDetail(NewsCard.from(post), post.getBody().current());
    }
}
