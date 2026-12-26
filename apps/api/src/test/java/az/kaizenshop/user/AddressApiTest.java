package az.kaizenshop.user;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.security.Role;
import az.kaizenshop.support.ApiTest;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

class AddressApiTest extends ApiTest {

    private static final String ADDRESSES = "/me/addresses";

    private String aylin;
    private String murad;

    @BeforeEach
    void signInShoppers() {
        aylin = accessToken(UUID.randomUUID(), Role.CUSTOMER);
        murad = accessToken(UUID.randomUUID(), Role.CUSTOMER);
    }

    @Test
    void theFirstAddressIsTheDefaultAndThereIsAlwaysExactlyOne() throws Exception {
        String home = create(aylin, "Ev", false);
        String work = create(aylin, "İş", false);
        expectDefault(home, 2);

        call(body(put(ADDRESSES + "/" + work), address("İş", true)), aylin).andExpect(status().isOk());
        expectDefault(work, 2);

        call(body(put(ADDRESSES + "/" + work), address("Ofis", false)), aylin)
                .andExpect(jsonPath("$.data.label").value("Ofis"))
                .andExpect(jsonPath("$.data.isDefault").value(true));

        call(delete(ADDRESSES + "/" + work), aylin).andExpect(status().isOk());
        expectDefault(home, 1);
    }

    @Test
    void somebodyElsesAddressDoesNotExist() throws Exception {
        String home = create(aylin, "Ev", false);

        call(body(put(ADDRESSES + "/" + home), address("Mənim", true)), murad).andExpect(status().isNotFound());
        call(delete(ADDRESSES + "/" + home), murad).andExpect(status().isNotFound());
        call(get(ADDRESSES), murad).andExpect(jsonPath("$.data").isEmpty());
        mvc.perform(get(ADDRESSES)).andExpect(status().isUnauthorized());
        expectDefault(home, 1);
    }

    @Test
    void inputIsCheckedAndTheBookHasALimit() throws Exception {
        Map<String, Object> empty = address("Ev", false);
        empty.put("line", " ");
        call(body(post(ADDRESSES), empty), aylin)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.data.line").exists());
        Map<String, Object> phone = address("Ev", false);
        phone.put("phone", "0501112233");
        call(body(post(ADDRESSES), phone), aylin).andExpect(status().isBadRequest());

        for (int i = 0; i < AddressService.MAX_ADDRESSES; i++) {
            create(aylin, "Ev " + i, false);
        }
        call(body(post(ADDRESSES), address("Artıq", false)), aylin).andExpect(status().isConflict());
    }

    private void expectDefault(String id, int total) throws Exception {
        call(get(ADDRESSES), aylin)
                .andExpect(jsonPath("$.data.length()").value(total))
                .andExpect(jsonPath("$.data[0].id").value(id))
                .andExpect(jsonPath("$.data[?(@.isDefault == true)]", hasSize(1)));
    }

    private String create(String token, String label, boolean isDefault) throws Exception {
        String response = call(body(post(ADDRESSES), address(label, isDefault)), token)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.phone").value("+994501112233"))
                .andReturn()
                .getResponse()
                .getContentAsString();
        return json.readTree(response).get("data").get("id").asString();
    }

    private static Map<String, Object> address(String label, boolean isDefault) {
        Map<String, Object> address = new HashMap<>();
        address.put("label", label);
        address.put("recipientName", "Aylin Məmmədova");
        address.put("phone", "+994 50 111 22 33");
        address.put("city", "Bakı");
        address.put("line", "Nizami küçəsi 1");
        address.put("isDefault", isDefault);
        return address;
    }

    private ResultActions call(MockHttpServletRequestBuilder request, String token) throws Exception {
        return mvc.perform(request.header(HttpHeaders.AUTHORIZATION, "Bearer " + token));
    }
}
