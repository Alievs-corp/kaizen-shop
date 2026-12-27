package az.kaizenshop.promotion;

import az.kaizenshop.common.ApiException;
import az.kaizenshop.config.AppProperties;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.UUID;
import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

@Component
public class CertificateVault {

    private static final Logger log = LoggerFactory.getLogger(CertificateVault.class);
    private static final String CIPHER = "AES/GCM/NoPadding";
    private static final int MIN_SECRET_BYTES = 32;
    private static final int NONCE_BYTES = 12;
    private static final int TAG_BITS = 128;

    private final SecureRandom random = new SecureRandom();
    private final SecretKeySpec key;

    public CertificateVault(AppProperties properties) {
        this.key = properties.certificates().configured()
                ? keyOf(properties.certificates().secret().getBytes(StandardCharsets.UTF_8))
                : null;
    }

    boolean available() {
        return key != null;
    }

    String seal(UUID id, String code) {
        byte[] nonce = new byte[NONCE_BYTES];
        random.nextBytes(nonce);
        try {
            byte[] sealed = cipher(Cipher.ENCRYPT_MODE, id, nonce).doFinal(code.getBytes(StandardCharsets.UTF_8));
            return Base64.getEncoder()
                    .encodeToString(ByteBuffer.allocate(nonce.length + sealed.length)
                            .put(nonce)
                            .put(sealed)
                            .array());
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("A certificate code could not be encrypted", e);
        }
    }

    String open(UUID id, String sealed) {
        try {
            ByteBuffer content = ByteBuffer.wrap(Base64.getDecoder().decode(sealed));
            byte[] nonce = new byte[NONCE_BYTES];
            content.get(nonce);
            byte[] code = new byte[content.remaining()];
            content.get(code);
            return new String(cipher(Cipher.DECRYPT_MODE, id, nonce).doFinal(code), StandardCharsets.UTF_8);
        } catch (GeneralSecurityException | IllegalStateException e) {
            log.error("The code of certificate {} could not be read, check CERTIFICATE_SECRET", id);
            throw ApiException.unavailable("The code cannot be shown right now");
        }
    }

    private Cipher cipher(int mode, UUID id, byte[] nonce) throws GeneralSecurityException {
        if (key == null) {
            throw new IllegalStateException("CERTIFICATE_SECRET is not set");
        }
        Cipher cipher = Cipher.getInstance(CIPHER);
        cipher.init(mode, key, new GCMParameterSpec(TAG_BITS, nonce));
        cipher.updateAAD(id.toString().getBytes(StandardCharsets.UTF_8));
        return cipher;
    }

    private static SecretKeySpec keyOf(byte[] secret) {
        if (secret.length < MIN_SECRET_BYTES) {
            throw new IllegalStateException("CERTIFICATE_SECRET must be at least 32 bytes");
        }
        try {
            return new SecretKeySpec(MessageDigest.getInstance("SHA-256").digest(secret), "AES");
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }
}
