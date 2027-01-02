package az.kaizenshop.user;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class AdminCustomerDtos {

    private AdminCustomerDtos() {
    }

    public record CustomerRow(
            UUID id, String phone, String email, String name, UserStatus status, String locale, Instant createdAt) {

        static CustomerRow from(User user) {
            return new CustomerRow(
                    user.getId(),
                    user.getPhone(),
                    user.getEmail(),
                    user.getName(),
                    user.getStatus(),
                    user.getLocale(),
                    user.getCreatedAt());
        }
    }

    public record CustomerDetail(
            UUID id,
            String phone,
            String email,
            String name,
            UserStatus status,
            String locale,
            Instant createdAt,
            List<AddressResponse> addresses) {

        static CustomerDetail from(User user, List<AddressResponse> addresses) {
            return new CustomerDetail(
                    user.getId(),
                    user.getPhone(),
                    user.getEmail(),
                    user.getName(),
                    user.getStatus(),
                    user.getLocale(),
                    user.getCreatedAt(),
                    addresses);
        }
    }
}
