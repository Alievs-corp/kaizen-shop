package az.kaizenshop.catalog;

import java.util.Set;
import java.util.UUID;

public record ProductChanged(Set<UUID> productIds) {
}
