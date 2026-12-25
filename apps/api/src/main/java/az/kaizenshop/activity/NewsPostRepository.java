package az.kaizenshop.activity;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface NewsPostRepository extends JpaRepository<NewsPost, UUID> {

    Optional<NewsPost> findBySlug(String slug);

    List<NewsPost> findAllByOrderByPublishedAtDescSlugAsc();

    Page<NewsPost> findByActiveTrueAndPublishedAtLessThanEqual(Instant now, Pageable pageable);
}
