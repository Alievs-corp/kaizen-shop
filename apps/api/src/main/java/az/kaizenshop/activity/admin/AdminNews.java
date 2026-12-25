package az.kaizenshop.activity.admin;

import az.kaizenshop.activity.NewsPost;
import az.kaizenshop.common.LocalizedText;
import java.time.Instant;
import java.util.UUID;

public record AdminNews(
        UUID id,
        String slug,
        LocalizedText title,
        LocalizedText summary,
        LocalizedText body,
        String accent,
        String imageUrl,
        Instant publishedAt,
        boolean active,
        Instant updatedAt) {

    static AdminNews from(NewsPost post) {
        return new AdminNews(
                post.getId(),
                post.getSlug(),
                post.getTitle(),
                post.getSummary(),
                post.getBody(),
                post.getAccent(),
                post.getImageUrl(),
                post.getPublishedAt(),
                post.isActive(),
                post.getUpdatedAt());
    }
}
