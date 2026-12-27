package az.kaizenshop.promotion;

import az.kaizenshop.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "gift_certificates")
public class GiftCertificate extends BaseEntity {

    @Column(name = "code_hash", nullable = false, updatable = false, unique = true, length = 64)
    private String codeHash;

    @Column(nullable = false, updatable = false, length = 4)
    private String ending;

    @Column(nullable = false, updatable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal balance;

    @Column(name = "expires_at")
    private Instant expiresAt;

    @Column(nullable = false)
    private boolean active = true;

    @Column(nullable = false, updatable = false, length = 300)
    private String note = "";

    @Column(nullable = false, updatable = false)
    private boolean purchased;
}
