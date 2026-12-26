package az.kaizenshop.promotion;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.repository.Repository;

public interface CertificateEntryRepository extends Repository<CertificateEntry, UUID> {

    CertificateEntry saveAndFlush(CertificateEntry entry);

    Optional<CertificateEntry> findByKey(String key);

    boolean existsByKey(String key);

    List<CertificateEntry> findByCertificateIdOrderByCreatedAtAscIdAsc(UUID certificateId);
}
