import { Locale } from "@/shared/interfaces/localization.interface";

const SITE_LOCALES: Record<Locale, string> = { en: "en-us", ru: "ru-ru", uk: "en-us" }

export const mojangRulesUrl = (locale: Locale): string => `https://www.minecraft.net/${SITE_LOCALES[locale]}/usage-guidelines`;