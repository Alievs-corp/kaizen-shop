package az.kaizenshop.activity.admin;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;

public record AdminDrawRequest(@Size(max = 100) List<@NotNull UUID> entryIds) {
}
