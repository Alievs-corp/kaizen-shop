import { z } from "zod";

import type { LocalizedText } from "./types";

export const contentLanguages = ["az", "ru", "en"] as const;

export type ContentLanguage = (typeof contentLanguages)[number];

export type LocalizedValues = Record<ContentLanguage, string>;

function tooLong(max: number): string {
  return `Ən çox ${max} simvol ola bilər`;
}

export function textField(max: number) {
  return z.string().trim().max(max, tooLong(max));
}

export function requiredText(max: number, message: string) {
  return z.string().trim().min(1, message).max(max, tooLong(max));
}

export function localizedField(max: number, required?: string) {
  return z.object({
    az: required ? requiredText(max, required) : textField(max),
    ru: textField(max),
    en: textField(max),
  });
}

export function slugField(max: number) {
  return textField(max).regex(
    /^(?:[a-z0-9]+(?:-[a-z0-9]+)*)?$/,
    "Yalnız kiçik latın hərfləri, rəqəm və tire işlədin",
  );
}

export const sortOrderField = z
  .string()
  .trim()
  .regex(/^\d{1,6}$/, "0 və ya müsbət tam ədəd yazın");

export const phoneField = textField(20).regex(/^[+0-9 ()-]*$/, "Yalnız rəqəm, boşluq, mötərizə, tire və + işlədin");

export function localizedValues(value?: LocalizedText | null): LocalizedValues {
  return { az: value?.az ?? "", ru: value?.ru ?? "", en: value?.en ?? "" };
}

const serverMessages: Record<string, string> = {
  "SKU already in use": "Bu SKU artıq istifadə olunur",
  "Stock has changed meanwhile": "Bu müddətdə say dəyişib. Səhifəni yeniləyib təzədən yazın",
  "Must be higher than the price": "Köhnə qiymət cari qiymətdən yüksək olmalıdır",
  "Category not found": "Kateqoriya tapılmadı",
  "Anime universe not found": "Anime kainatı tapılmadı",
  "Seller not found": "Satıcı tapılmadı",
  "An active product needs an active variant": "Aktiv məhsulun ən azı bir aktiv variantı olmalıdır",
  "Must be below 100": "Endirim 100 faizdən az olmalıdır",
  "Must not be negative": "Mənfi ola bilməz",
  "Must not be below the number sold": "Limit artıq satılan qutuların sayından az ola bilməz",
  "The same item is listed twice": "Eyni məhsul iki dəfə əlavə olunub",
  "Item not found": "Seçilənlərdən biri artıq mövcud deyil, onu siyahıdan silin",
  "The pool is smaller than the item count": "Aktiv qutunun hovuzunda ən azı qutudakı məhsul sayı qədər məhsul olmalıdır",
  "Must be after the start": "Bitmə vaxtı başlama vaxtından sonra olmalıdır",
  "Must not be after the start": "Qeydiyyat tədbir başlayandan gec bağlana bilməz",
  "Must not be below the number registered": "Artıq qeydiyyatdan keçənlərin sayından az ola bilməz",
  "Must not change after the first entry": "İlk iştirakçıdan sonra növ dəyişdirilə bilməz",
  "Winners are already drawn": "Qaliblər artıq seçilib",
  "Entries are still open": "İştirak hələ bağlanmayıb",
  "There are no entries": "Heç kim iştirak etməyib",
  "Choose the winners": "Qalibləri seçin",
  "Too many winners": "Mükafat sayından çox qalib seçilib",
  "Entry not found": "İştirakçı tapılmadı",
  "Must not be below the number rewarded": "Artıq bonus alanların sayından az ola bilməz",
  "This quest has changed, read it again":
    "Tapşırığı bu arada başqası dəyişib. Səhifəni yeniləyin və dəyişikliyinizi yenidən edin.",
  "This submission has changed, read it again": "Cavab dəyişib, onu yenidən oxuyun",
  "You cannot review your own submission": "Öz cavabınızı yoxlaya bilməzsiniz",
  "All rewards of this quest are taken": "Bu tapşırığın bütün bonusları verilib",
  "The bonus programme is switched off": "Bonus proqramı söndürülüb, təsdiq etmək üçün əvvəlcə onu işə salın",
  "Write the reason": "Səbəbi yazın",
  "Write a title": "Başlığı yazın",
  "Each rank needs a higher threshold than the one before": "Hər rütbənin həddi əvvəlkindən böyük olmalıdır",
  "The same rank is listed twice": "Eyni rütbə iki dəfə göndərilib. Səhifəni yeniləyin.",
  "Must not be zero": "0 ola bilməz",
  "The customer has fewer bonuses": "Müştərinin balansında bu qədər bonus yoxdur",
  "A percentage cannot be above 100": "Faiz 100-dən çox ola bilməz",
  "Choose what the campaign covers": "Kampaniyanın nəyə aid olduğunu seçin",
  "This code is already in use": "Bu kod artıq var, başqa kod yazın",
  "Customer not found": "Müştəri tapılmadı",
  "Must be in the future": "Gələcək vaxt seçin",
  "This certificate was already issued":
    "Bu sertifikat artıq yaradılıb, amma kodu bu səhifəyə çatmayıb. Siyahıda onu söndürün və yenisini yaradın.",
  "Only a paid order can be refunded": "Yalnız ödənilmiş sifarişin pulu qaytarıla bilər",
  "Another refund of this order is not finished yet": "Bu sifarişin əvvəlki geri qaytarması hələ bitməyib",
  "Another refund was made meanwhile, check the order again":
    "Bu arada başqa geri qaytarma edilib. Sifarişi yenidən yoxlayın",
  "The order has no payment to refund": "Bu sifarişdə qaytarılacaq kart ödənişi yoxdur",
  "This request was already used for another refund": "Bu sorğu artıq işlədilib. Pəncərəni bağlayıb yenidən açın",
  "Enter an amount": "Qaytarılacaq məbləği yazın",
  "Only an unused and active certificate can be refunded":
    "Yalnız işlədilməmiş və aktiv sertifikatın pulu qaytarıla bilər. Pəncərəni yenidən açıb vəziyyətə baxın.",
  "The certificate has no payment to refund": "Bu sertifikatda qaytarılacaq kart ödənişi yoxdur",
  "The money of this certificate was returned to the card":
    "Bu sertifikatın pulu karta qaytarılıb və ya qaytarılır, onu aktiv etmək olmaz",
  "Payriff returns money only for 30 days": "Payriff pulu yalnız 30 gün ərzində qaytarır",
  "The same amount is listed twice": "Bu məbləğ artıq var",
  "Choose the returned items": "Qaytarılan məhsulları seçin",
  "The items must add up to the amount": "Məhsulların cəmi qaytarılan məbləğə bərabər olmalıdır",
  "The same category is listed twice": "Eyni kateqoriya iki dəfə göndərilib. Səhifəni yeniləyin.",
  "This request was already used for another payout": "Bu sorğu artıq işlədilib. Səhifəni yeniləyib yenidən yazın",
  "Payout not found": "Ödəniş tapılmadı",
  "An SMS can have 300 characters at most": "SMS ən çox 300 simvol ola bilər",
};

const payoutLimit = /^Up to ([\d.]+) can be paid out$/;

const rangeMessage = /^(Price|Stock) out of range for (.+)$/;

export function translateServerMessage(message: string): string {
  const range = rangeMessage.exec(message);
  if (range) return `${range[1] === "Price" ? "Qiymət" : "Stok"} icazə verilən həddən çıxır (SKU: ${range[2]})`;
  const payout = payoutLimit.exec(message);
  if (payout) return `Hazırda ən çox ${payout[1]} ₼ ödəmək olar`;
  return Object.hasOwn(serverMessages, message) ? (serverMessages[message] ?? message) : message;
}

export function fieldPath(serverKey: string): string {
  return serverKey.replace(/\[(\d+)\]/g, ".$1");
}

export function firstLocaleWithError(errors: unknown): ContentLanguage | null {
  if (typeof errors !== "object" || errors === null) return null;
  const record = errors as Record<string, unknown>;
  for (const locale of contentLanguages) if (record[locale]) return locale;
  for (const [key, value] of Object.entries(record)) {
    if (key === "ref") continue;
    const found = firstLocaleWithError(value);
    if (found) return found;
  }
  return null;
}
