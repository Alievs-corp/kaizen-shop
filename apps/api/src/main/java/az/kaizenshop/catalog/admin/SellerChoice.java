package az.kaizenshop.catalog.admin;

import java.util.UUID;
import tools.jackson.core.JsonParser;
import tools.jackson.databind.DeserializationContext;
import tools.jackson.databind.ValueDeserializer;
import tools.jackson.databind.annotation.JsonDeserialize;

@JsonDeserialize(using = SellerChoice.Reader.class)
public record SellerChoice(UUID id) {

    static class Reader extends ValueDeserializer<SellerChoice> {

        @Override
        public SellerChoice deserialize(JsonParser parser, DeserializationContext context) {
            return new SellerChoice(context.readValue(parser, UUID.class));
        }

        @Override
        public Object getNullValue(DeserializationContext context) {
            return new SellerChoice(null);
        }

        @Override
        public Object getAbsentValue(DeserializationContext context) {
            return null;
        }
    }
}
