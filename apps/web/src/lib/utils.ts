import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function latinNameLang(name: string): "en" | undefined {
  return /^[\x20-\x7e]+$/.test(name) ? "en" : undefined;
}

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
