package az.kaizenshop.user;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.security.Role;
import az.kaizenshop.support.ApiTest;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;

class AdminCustomerApiTest extends ApiTest {

    private static final String CUSTOMERS = "/admin/customers";

    @Test
    void customersAreSearchedFilteredAndSortedWithoutStaff() throws Exception {
        customer("+994501112233", "Aysel", "ACTIVE");
        customer("+994502223344", "Murad", "BLOCKED");
        accessToken(UUID.randomUUID(), Role.STAFF);
        accessToken(UUID.randomUUID(), Role.SELLER);

        mvc.perform(as(Role.ADMIN, get(CUSTOMERS).param("sort", "name_desc")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements").value(2))
                .andExpect(jsonPath("$.data.content[0].name").value("Murad"))
                .andExpect(jsonPath("$.data.content[1].phone").value("+994501112233"));
        mvc.perform(as(Role.ADMIN, get(CUSTOMERS).param("q", "ayse")))
                .andExpect(jsonPath("$.data.totalElements").value(1))
                .andExpect(jsonPath("$.data.content[0].name").value("Aysel"));
        mvc.perform(as(Role.ADMIN, get(CUSTOMERS).param("q", "50 222")))
                .andExpect(jsonPath("$.data.totalElements").value(1))
                .andExpect(jsonPath("$.data.content[0].name").value("Murad"));
        mvc.perform(as(Role.ADMIN, get(CUSTOMERS).param("q", "050 111 22 33")))
                .andExpect(jsonPath("$.data.totalElements").value(1))
                .andExpect(jsonPath("$.data.content[0].name").value("Aysel"));
        mvc.perform(as(Role.ADMIN, get(CUSTOMERS).param("status", "BLOCKED").param("q", "aysel")))
                .andExpect(jsonPath("$.data.totalElements").value(0));
    }

    @Test
    void aCustomerIsShownWithTheirOwnAddresses() throws Exception {
        UUID aysel = customer("+994501112233", "Aysel", "ACTIVE");
        UUID murad = customer("+994502223344", "Murad", "ACTIVE");
        address(aysel, "Nizami 1");
        address(murad, "Nizami 2");

        mvc.perform(as(Role.ADMIN, get(CUSTOMERS + "/" + aysel)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.name").value("Aysel"))
                .andExpect(jsonPath("$.data.addresses.length()").value(1))
                .andExpect(jsonPath("$.data.addresses[0].line").value("Nizami 1"))
                .andExpect(jsonPath("$.data.addresses[0].isDefault").value(true));
    }

    @Test
    void staffAccountsAreNotCustomers() throws Exception {
        UUID staff = UUID.randomUUID();
        accessToken(staff, Role.STAFF);

        mvc.perform(as(Role.ADMIN, get(CUSTOMERS + "/" + staff))).andExpect(status().isNotFound());
        mvc.perform(as(Role.ADMIN, get(CUSTOMERS + "/" + UUID.randomUUID()))).andExpect(status().isNotFound());
    }

    private UUID customer(String phone, String name, String status) {
        UUID id = UUID.randomUUID();
        accessToken(id, Role.CUSTOMER);
        jdbc.update("update users set phone = ?, name = ?, status = ? where id = ?", phone, name, status, id);
        return id;
    }

    private void address(UUID owner, String line) throws Exception {
        mvc.perform(body(
                                post("/me/addresses"),
                                Map.of(
                                        "recipientName", "Aysel",
                                        "phone", "+994501112233",
                                        "city", "Bakı",
                                        "line", line,
                                        "isDefault", false))
                        .header(
                                HttpHeaders.AUTHORIZATION,
                                "Bearer " + jwt.issueAccess(owner, session(owner)).token()))
                .andExpect(status().is2xxSuccessful());
    }
}
