import type { SupportedLocale } from "@cybershield/shared";
import en from "@/messages/en.json";
import hi from "@/messages/hi.json";
import kn from "@/messages/kn.json";

const DICTS: Record<SupportedLocale, typeof en> = { en, hi, kn };

export function useMessages(locale: SupportedLocale) {
  return DICTS[locale] ?? en;
}
