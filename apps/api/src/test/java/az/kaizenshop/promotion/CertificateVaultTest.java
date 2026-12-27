package az.kaizenshop.promotion;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import az.kaizenshop.common.ApiException;
import az.kaizenshop.config.AppProperties;
import az.kaizenshop.config.AppProperties.Certificates;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class CertificateVaultTest {

    private static final String CODE = "ABCD2345EFGH6789";
    private static final String SECRET = "0123456789-0123456789-0123456789";

    private final UUID id = UUID.randomUUID();

    @Test
    void aCodeIsReadOnlyWithItsKeyAndItsCertificate() {
        CertificateVault vault = vault(SECRET);
        String sealed = vault.seal(id, CODE);

        assertThat(sealed).doesNotContain(CODE).hasSizeLessThanOrEqualTo(120);
        assertThat(vault.seal(id, CODE)).isNotEqualTo(sealed);
        assertThat(vault.open(id, sealed)).isEqualTo(CODE);
        assertThatThrownBy(() -> vault.open(UUID.randomUUID(), sealed)).isInstanceOf(ApiException.class);
        assertThatThrownBy(() -> vault(SECRET + "x").open(id, sealed)).isInstanceOf(ApiException.class);
    }

    @Test
    void withoutASecretNothingIsSealed() {
        CertificateVault vault = vault(" ");
        assertThat(vault.available()).isFalse();
        assertThatThrownBy(() -> vault.seal(id, CODE)).isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> vault("short")).isInstanceOf(IllegalStateException.class);
    }

    private static CertificateVault vault(String secret) {
        return new CertificateVault(
                new AppProperties(null, null, null, null, null, null, null, null, new Certificates(secret)));
    }
}
