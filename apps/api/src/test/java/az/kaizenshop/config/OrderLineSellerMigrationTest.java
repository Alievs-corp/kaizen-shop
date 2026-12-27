package az.kaizenshop.config;

import static org.assertj.core.api.Assertions.assertThat;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.UUID;
import liquibase.Contexts;
import liquibase.LabelExpression;
import liquibase.Liquibase;
import liquibase.changelog.ChangeSet;
import liquibase.database.Database;
import liquibase.database.DatabaseFactory;
import liquibase.database.jvm.JdbcConnection;
import liquibase.resource.ClassLoaderResourceAccessor;
import org.junit.jupiter.api.Test;

class OrderLineSellerMigrationTest {

    private static final String CHANGELOG = "db/changelog/db.changelog-master.yaml";
    private static final String CHANGESET = "018-order-line-seller";
    private static final String SELLER = "00000000-0000-0000-0000-000000000001";
    private static final String SOLD = "00000000-0000-0000-0000-000000000002";
    private static final String OWN = "00000000-0000-0000-0000-000000000003";
    private static final String OTHER = "00000000-0000-0000-0000-000000000004";

    @Test
    void oldLinesTakeTheSellerOfTheirProduct() throws Exception {
        String url = "jdbc:h2:mem:" + UUID.randomUUID() + ";MODE=PostgreSQL";
        try (Connection connection = DriverManager.getConnection(url, "sa", "")) {
            Database database = DatabaseFactory.getInstance()
                    .findCorrectDatabaseImplementation(new JdbcConnection(connection));
            Liquibase liquibase = new Liquibase(CHANGELOG, new ClassLoaderResourceAccessor(), database);
            int earlier = liquibase.getDatabaseChangeLog().getChangeSets().stream()
                    .map(ChangeSet::getId)
                    .toList()
                    .indexOf(CHANGESET);
            assertThat(earlier).isPositive();
            liquibase.update(earlier, new Contexts(), new LabelExpression());
            fill(connection);
            connection.commit();

            liquibase.update(new Contexts(), new LabelExpression());

            assertThat(seller(connection, SOLD)).isEqualTo(SELLER);
            assertThat(seller(connection, OWN)).isNull();
        }
    }

    private static void fill(Connection connection) throws Exception {
        try (Statement statement = connection.createStatement()) {
            statement.execute("insert into seller (id, name, slug, created_at, updated_at) values ('" + SELLER
                    + "', 'Ronin', 'ronin', now(), now())");
            statement.execute("insert into categories (id, slug, name_az, name_ru, name_en, accent, created_at, "
                    + "updated_at) values ('" + OTHER + "', 'c', 'c', 'c', 'c', 'sun', now(), now())");
            product(statement, SOLD, "'" + SELLER + "'");
            product(statement, OWN, "null");
            statement.execute("insert into users (id, phone, role, status, locale, created_at, updated_at) values ('"
                    + OTHER + "', '+994500000001', 'CUSTOMER', 'ACTIVE', 'az', now(), now())");
            statement.execute("insert into orders (id, number, user_id, request_id, status, fulfilment, contact_name, "
                    + "contact_phone, branch_id, subtotal, campaign_discount, promo_discount, bonuses_used, certificate_used, "
                    + "delivery_fee, total, item_count, reserved_until, created_at, updated_at) values ('" + OTHER
                    + "', 1, '" + OTHER + "', '" + OTHER + "', 'PAID', 'PICKUP', 'A', 'B', '" + OTHER + "', 2, 0, 0, 0, 0, 0, 2, 2, "
                    + "now(), now(), now())");
            int position = 0;
            for (String product : new String[] {SOLD, OWN}) {
                statement.execute("insert into order_lines (id, order_id, position, variant_id, product_id, slug, "
                        + "product_name_az, product_name_ru, product_name_en, variant_name_az, variant_name_ru, "
                        + "variant_name_en, unit_price, quantity, line_total, campaign_discount, promo_discount, "
                        + "created_at, updated_at) values ('" + product + "', '" + OTHER + "', " + position++ + ", '"
                        + product + "', '" + product + "', 's', 'n', 'n', 'n', '', '', '', 1, 1, 1, 0, 0, now(), "
                        + "now())");
            }
        }
    }

    private static void product(Statement statement, String id, String seller) throws Exception {
        statement.execute("insert into products (id, category_id, seller_id, slug, name_az, name_ru, name_en, "
                + "description_az, description_ru, description_en, created_at, updated_at) values ('" + id + "', '"
                + OTHER + "', " + seller + ", '" + id + "', 'n', 'n', 'n', '', '', '', now(), now())");
    }

    private static String seller(Connection connection, String line) throws Exception {
        try (Statement statement = connection.createStatement();
                ResultSet result = statement.executeQuery("select seller_id from order_lines where id = '" + line + "'")) {
            result.next();
            return result.getString(1);
        }
    }
}
