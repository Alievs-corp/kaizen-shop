package az.kaizenshop.promotion;

import jakarta.persistence.LockModeType;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface GiftCertificateRepository
        extends JpaRepository<GiftCertificate, UUID>, JpaSpecificationExecutor<GiftCertificate> {

    Optional<GiftCertificate> findByCodeHash(String codeHash);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from GiftCertificate c where c.codeHash = :codeHash")
    Optional<GiftCertificate> lockByCodeHash(@Param("codeHash") String codeHash);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from GiftCertificate c where c.id = :id")
    Optional<GiftCertificate> lockById(@Param("id") UUID id);
}
