package az.kaizenshop.catalog;

public enum StockStatus {
    IN_STOCK,
    LOW_STOCK,
    OUT_OF_STOCK;

    public static final int LOW_STOCK_LIMIT = 5;

    public static StockStatus of(int quantity) {
        if (quantity <= 0) {
            return OUT_OF_STOCK;
        }
        return quantity <= LOW_STOCK_LIMIT ? LOW_STOCK : IN_STOCK;
    }
}
