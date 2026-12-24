package az.kaizenshop.settings;

public record SettingsResponse(
        String phone,
        String email,
        String address,
        String instagramUrl,
        String tiktokUrl,
        String youtubeUrl,
        String telegramUrl,
        String whatsappUrl) {

    static SettingsResponse from(StoreSettings settings) {
        return new SettingsResponse(
                settings.getPhone(),
                settings.getEmail(),
                settings.getAddress(),
                settings.getInstagramUrl(),
                settings.getTiktokUrl(),
                settings.getYoutubeUrl(),
                settings.getTelegramUrl(),
                settings.getWhatsappUrl());
    }
}
