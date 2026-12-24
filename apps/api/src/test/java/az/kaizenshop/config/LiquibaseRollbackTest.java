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
import liquibase.database.Database;
import liquibase.database.DatabaseFactory;
import liquibase.database.jvm.JdbcConnection;
import liquibase.resource.ClassLoaderResourceAccessor;
import org.junit.jupiter.api.Test;

class LiquibaseRollbackTest {

    private static final String CHANGELOG = "db/changelog/db.changelog-master.yaml";

    @Test
    void everyChangesetCanBeRolledBackAndAppliedAgain() throws Exception {
        String url = "jdbc:h2:mem:" + UUID.randomUUID() + ";MODE=PostgreSQL";
        try (Connection connection = DriverManager.getConnection(url, "sa", "")) {
            Database database = DatabaseFactory.getInstance()
                    .findCorrectDatabaseImplementation(new JdbcConnection(connection));
            Liquibase liquibase = new Liquibase(CHANGELOG, new ClassLoaderResourceAccessor(), database);

            liquibase.update(new Contexts(), new LabelExpression());
            int applied = liquibase.getDatabaseChangeLog().getChangeSets().size();
            assertThat(tables(connection)).isEqualTo(11);

            liquibase.rollback(applied, "");
            assertThat(tables(connection)).isZero();

            liquibase.update(new Contexts(), new LabelExpression());
            assertThat(tables(connection)).isEqualTo(11);
        }
    }

    private static int tables(Connection connection) throws Exception {
        try (Statement statement = connection.createStatement();
                ResultSet result = statement.executeQuery(
                        "select count(*) from information_schema.tables where lower(table_schema) = 'public' "
                                + "and lower(table_name) not like 'databasechangelog%'")) {
            result.next();
            return result.getInt(1);
        }
    }
}
