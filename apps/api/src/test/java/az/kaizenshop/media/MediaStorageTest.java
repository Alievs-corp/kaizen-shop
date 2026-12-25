package az.kaizenshop.media;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import az.kaizenshop.common.ApiException;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

class MediaStorageTest {

    @Test
    void uploadsAreUnavailableUntilABucketIsConfigured() {
        assertThatThrownBy(() -> new UnconfiguredMediaStorage().requireAvailable())
                .isInstanceOfSatisfying(ApiException.class, failure -> assertThat(failure.getStatus())
                        .isEqualTo(HttpStatus.SERVICE_UNAVAILABLE));
    }
}
