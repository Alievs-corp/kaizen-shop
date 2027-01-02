package az.kaizenshop.user;

import az.kaizenshop.auth.PhoneNumbers;
import az.kaizenshop.common.ApiException;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AddressService {

    static final int MAX_ADDRESSES = 10;

    private final AddressRepository addresses;
    private final UserRepository users;

    public AddressService(AddressRepository addresses, UserRepository users) {
        this.addresses = addresses;
        this.users = users;
    }

    @Transactional(readOnly = true)
    public List<AddressResponse> list(UUID userId) {
        return own(userId).stream().map(AddressResponse::from).toList();
    }

    @Transactional
    public AddressResponse create(UUID userId, AddressRequest request) {
        lockOwner(userId);
        List<Address> existing = own(userId);
        if (existing.size() >= MAX_ADDRESSES) {
            throw ApiException.conflict("The address book is full");
        }
        Address address = new Address();
        address.setUserId(userId);
        fill(address, request);
        if (request.isDefault() || existing.isEmpty()) {
            prefer(address, existing);
        }
        return AddressResponse.from(addresses.save(address));
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void remember(UUID userId, AddressRequest request) {
        List<Address> existing = own(userId);
        boolean known = existing.stream()
                .anyMatch(address -> address.getCity().equalsIgnoreCase(request.city().trim())
                        && address.getLine().equalsIgnoreCase(request.line().trim()));
        if (!known && existing.size() < MAX_ADDRESSES) {
            create(userId, request);
        }
    }

    @Transactional
    public AddressResponse update(UUID userId, UUID id, AddressRequest request) {
        lockOwner(userId);
        List<Address> existing = own(userId);
        Address address = find(existing, id);
        fill(address, request);
        if (request.isDefault()) {
            prefer(address, existing);
        }
        return AddressResponse.from(address);
    }

    @Transactional
    public void delete(UUID userId, UUID id) {
        lockOwner(userId);
        List<Address> existing = own(userId);
        Address address = find(existing, id);
        addresses.delete(address);
        if (address.isPreferred()) {
            existing.stream().filter(other -> !other.equals(address)).findFirst().ifPresent(next -> next.setPreferred(true));
        }
    }

    private void lockOwner(UUID userId) {
        users.lockById(userId).orElseThrow(() -> ApiException.notFound("User not found"));
    }

    private List<Address> own(UUID userId) {
        return addresses.findByUserIdOrderByPreferredDescCreatedAtDescIdAsc(userId);
    }

    private static Address find(List<Address> existing, UUID id) {
        return existing.stream()
                .filter(address -> address.getId().equals(id))
                .findFirst()
                .orElseThrow(() -> ApiException.notFound("Address not found"));
    }

    private static void prefer(Address address, List<Address> existing) {
        existing.forEach(other -> other.setPreferred(false));
        address.setPreferred(true);
    }

    private static void fill(Address address, AddressRequest request) {
        address.setLabel(optional(request.label()));
        address.setRecipientName(request.recipientName().trim());
        address.setPhone(PhoneNumbers.normalize(request.phone()));
        address.setCity(request.city().trim());
        address.setLine(request.line().trim());
        address.setNote(optional(request.note()));
    }

    private static String optional(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
