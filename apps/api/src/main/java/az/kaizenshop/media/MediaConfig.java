package az.kaizenshop.media;

import az.kaizenshop.config.AppProperties;
import java.net.URI;
import java.time.Duration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.core.checksums.RequestChecksumCalculation;
import software.amazon.awssdk.core.checksums.ResponseChecksumValidation;
import software.amazon.awssdk.http.urlconnection.UrlConnectionHttpClient;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.S3ClientBuilder;

@Configuration
public class MediaConfig {

    @Bean
    public MediaStorage mediaStorage(AppProperties properties) {
        AppProperties.Media media = properties.media();
        if (!media.configured()) {
            return new UnconfiguredMediaStorage();
        }
        return new S3MediaStorage(client(media), media.bucket(), media.publicUrl());
    }

    private static S3Client client(AppProperties.Media media) {
        S3ClientBuilder builder = S3Client.builder()
                .region(Region.of(media.region()))
                .credentialsProvider(StaticCredentialsProvider.create(
                        AwsBasicCredentials.create(media.accessKey(), media.secretKey())))
                .httpClientBuilder(UrlConnectionHttpClient.builder()
                        .connectionTimeout(Duration.ofSeconds(5))
                        .socketTimeout(Duration.ofSeconds(20)))
                .requestChecksumCalculation(RequestChecksumCalculation.WHEN_REQUIRED)
                .responseChecksumValidation(ResponseChecksumValidation.WHEN_REQUIRED)
                .forcePathStyle(true);
        if (media.endpoint() != null && !media.endpoint().isBlank()) {
            builder.endpointOverride(URI.create(media.endpoint()));
        }
        return builder.build();
    }
}
