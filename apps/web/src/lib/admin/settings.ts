import { z } from "zod";

import { phoneField, textField } from "./fields";

const link = textField(500).regex(/^(?:https:\/\/\S+)?$/, "Ünvan https:// ilə başlamalıdır");

export const settingsFormSchema = z.object({
  phone: phoneField,
  email: textField(255).refine(
    (value) => value === "" || z.email().safeParse(value).success,
    "Düzgün e-poçt ünvanı yazın",
  ),
  address: textField(255),
  instagramUrl: link,
  tiktokUrl: link,
  youtubeUrl: link,
  telegramUrl: link,
  whatsappUrl: link,
});

export type SettingsFormValues = z.infer<typeof settingsFormSchema>;

export function isSettingsField(path: string): boolean {
  return Object.hasOwn(settingsFormSchema.shape, path);
}
