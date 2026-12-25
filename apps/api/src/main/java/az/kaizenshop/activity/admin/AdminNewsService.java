package az.kaizenshop.activity.admin;

import az.kaizenshop.activity.NewsPost;
import az.kaizenshop.activity.NewsPostRepository;
import az.kaizenshop.audit.AuditService;
import az.kaizenshop.common.ApiException;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminNewsService {

    private static final String ENTITY = "NewsPost";

    private final NewsPostRepository posts;
    private final AuditService audit;

    public AdminNewsService(NewsPostRepository posts, AuditService audit) {
        this.posts = posts;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public List<AdminNews> list() {
        return posts.findAllByOrderByPublishedAtDescSlugAsc().stream()
                .map(AdminNews::from)
                .toList();
    }

    @Transactional
    public AdminNews create(AdminNewsRequest request) {
        NewsPost post = new NewsPost();
        apply(post, request);
        AdminNews after = AdminNews.from(posts.saveAndFlush(post));
        audit.record("NEWS_CREATE", ENTITY, after.id(), null, after);
        return after;
    }

    @Transactional
    public AdminNews update(UUID id, AdminNewsRequest request) {
        NewsPost post = find(id);
        AdminNews before = AdminNews.from(post);
        apply(post, request);
        posts.flush();
        AdminNews after = AdminNews.from(post);
        audit.record("NEWS_UPDATE", ENTITY, id, before, after);
        return after;
    }

    @Transactional
    public void delete(UUID id) {
        NewsPost post = find(id);
        AdminNews before = AdminNews.from(post);
        posts.delete(post);
        posts.flush();
        audit.record("NEWS_DELETE", ENTITY, id, before, null);
    }

    private void apply(NewsPost post, AdminNewsRequest request) {
        post.setSlug(ActivityTexts.slugFor(request.slug(), request.title().az(), slug -> taken(slug, post.getId())));
        post.setTitle(request.title().toText());
        post.setSummary(request.summary().toText());
        post.setBody(request.body().toText());
        post.setAccent(request.accent());
        post.setImageUrl(request.imageUrl());
        post.setPublishedAt(request.publishedAt());
        post.setActive(request.active());
    }

    private boolean taken(String slug, UUID id) {
        return posts.findBySlug(slug).filter(other -> !other.getId().equals(id)).isPresent();
    }

    private NewsPost find(UUID id) {
        return posts.findById(id).orElseThrow(() -> ApiException.notFound("News post not found"));
    }
}
