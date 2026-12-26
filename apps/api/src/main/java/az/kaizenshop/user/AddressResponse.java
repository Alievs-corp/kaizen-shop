package az.kaizenshop.user;

import java.util.UUID;

public record AddressResponse(
        UUID id,
        String label,
        String recipientName,
        String phone,
        String city,
        String line,
        String note,
        boolean isDefault) {

    static AddressResponse from(Address address) {
        return new AddressResponse(
                address.getId(),
                address.getLabel(),
                address.getRecipientName(),
                address.getPhone(),
                address.getCity(),
                address.getLine(),
                address.getNote(),
                address.isPreferred());
    }
}
