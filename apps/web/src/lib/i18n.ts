import type { SupportedLocale } from "@cybershield/shared";

export type LocalizedJson = { en: string; hi?: string; kn?: string } | string | null | undefined;

export function pickLocaleText(val: LocalizedJson, locale: SupportedLocale): string {
  if (!val) return "";
  if (typeof val === "string") return val;
  return val[locale] || val.en || "";
}
