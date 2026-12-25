package az.kaizenshop.activity;

import az.kaizenshop.catalog.Accents;
import az.kaizenshop.common.BaseEntity;
import az.kaizenshop.common.LocalizedText;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "news_posts")
public class NewsPost extends BaseEntity {

    @Column(nullable = false, unique = true, length = 180)
    private String slug;

    @Embedded
    @AttributeOverride(name = "az", column = @Column(name = "title_az", nullable = false, length = 160))
    @AttributeOverride(name = "ru", column = @Column(name = "title_ru", nullable = false, length = 160))
    @AttributeOverride(name = "en", column = @Column(name = "title_en", nullable = false, length = 160))
    private LocalizedText title = LocalizedText.empty();

    @Embedded
    @AttributeOverride(name = "az", column = @Column(name = "summary_az", nullable = false, length = 300))
    @AttributeOverride(name = "ru", column = @Column(name = "summary_ru", nullable = false, length = 300))
    @AttributeOverride(name = "en", column = @Column(name = "summary_en", nullable = false, length = 300))
    private LocalizedText summary = LocalizedText.empty();

    @Embedded
    @AttributeOverride(name = "az", column = @Column(name = "body_az", nullable = false, length = 10000))
    @AttributeOverride(name = "ru", column = @Column(name = "body_ru", nullable = false, length = 10000))
    @AttributeOverride(name = "en", column = @Column(name = "body_en", nullable = false, length = 10000))
    private LocalizedText body = LocalizedText.empty();

    @Column(nullable = false, length = 20)
    private String accent = Accents.DEFAULT;

    @Column(name = "image_url", length = 500)
    private String imageUrl;

    @Column(name = "published_at", nullable = false)
    private Instant publishedAt;

    @Column(nullable = false)
    private boolean active;
}
