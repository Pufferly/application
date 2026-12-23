import { Locale } from "@/shared/interfaces/localization.interface";

const SITE_URL = "https://pufferly.net";
const SITE_PATHS: Record<Locale, string> = { en: "", ru: "/ru", uk: "/uk" }

export const legalUrl = (locale: Locale, document: "terms" | "privacy"): string => `${SITE_URL}${SITE_PATHS[locale]}/${document}`;