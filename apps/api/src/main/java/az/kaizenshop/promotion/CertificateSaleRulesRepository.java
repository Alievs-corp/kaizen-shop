package az.kaizenshop.promotion;

import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface CertificateSaleRulesRepository extends JpaRepository<CertificateSaleRules, UUID> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from CertificateSaleRules r where r.id = :id")
    Optional<CertificateSaleRules> lockById(@Param("id") UUID id);

    @Modifying
    @Query(
            value = "insert into certificate_sale_rules (id, valid_months, created_at, updated_at) "
                    + "values (:id, :months, :at, :at) on conflict do nothing",
            nativeQuery = true)
    void insertIfAbsent(@Param("id") UUID id, @Param("months") int months, @Param("at") Instant at);
}
