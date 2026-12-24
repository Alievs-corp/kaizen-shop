package az.kaizenshop.branch;

import java.math.BigDecimal;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@Order(11)
@Profile("local & !production")
public class BranchDemoSeeder implements ApplicationRunner {

    private final BranchRepository branches;

    public BranchDemoSeeder(BranchRepository branches) {
        this.branches = branches;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (branches.count() > 0) {
            return;
        }
        save("Nümunə filial: Nizami", "40.377700", "49.892000", 1);
        save("Nümunə filial: Gənclik", "40.400400", "49.851500", 2);
    }

    private void save(String name, String latitude, String longitude, int sortOrder) {
        Branch branch = new Branch();
        branch.setName(name);
        branch.setCity("Bakı");
        branch.setLatitude(new BigDecimal(latitude));
        branch.setLongitude(new BigDecimal(longitude));
        branch.setOpeningHours("10:00-21:00");
        branch.setSortOrder(sortOrder);
        branches.save(branch);
    }
}
