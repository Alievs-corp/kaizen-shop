package az.kaizenshop.mysterybox;

import az.kaizenshop.catalog.Category;
import az.kaizenshop.catalog.Product;
import az.kaizenshop.common.LocalizedText;
import az.kaizenshop.common.Money;
import az.kaizenshop.support.ApiTest;
import az.kaizenshop.user.User;
import az.kaizenshop.user.UserRepository;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.function.Consumer;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;

abstract class MysteryBoxTest extends ApiTest {

    @Autowired
    protected MysteryBoxRepository boxes;

    @Autowired
    protected UserRepository users;

    protected UUID aylin;
    protected Category figures;

    @BeforeEach
    void seedShopper() {
        aylin = user("+994501112233");
        figures = category("figures", null);
    }

    protected UUID user(String phone) {
        User user = new User();
        user.setPhone(phone);
        return users.save(user).getId();
    }

    protected List<UUID> variants(int products, int stock) {
        List<UUID> ids = new ArrayList<>();
        for (int i = 0; i < products; i++) {
            Product product = product("item-" + productRepository.count(), figures, null, p -> variant(p, "", "10.00", stock));
            ids.add(product.getVariants().getFirst().getId());
        }
        return ids;
    }

    protected UUID box(String slug, List<UUID> variantIds, Consumer<MysteryBox> setup) {
        MysteryBox box = new MysteryBox();
        box.setSlug(slug);
        box.setName(LocalizedText.same(slug));
        box.setPrice(Money.of("25.00"));
        box.setApproximateValue(Money.of("40.00"));
        box.setItemCount(2);
        box.setActive(true);
        variantIds.forEach(id -> box.getPool().add(new PoolItem(id, 1)));
        setup.accept(box);
        return boxes.save(box).getId();
    }

    protected int totalStock() {
        Integer total = jdbc.queryForObject("select coalesce(sum(stock), 0) from product_variants", Integer.class);
        return total == null ? 0 : total;
    }

    protected int sold(UUID boxId) {
        return boxes.findById(boxId).orElseThrow().getSoldCount();
    }
}
