import { Locale } from "@/shared/interfaces/localization.interface";

const SITE_URL = "https://pufferly.net";
const SITE_PATHS: Record<Locale, string> = { en: "", ru: "/ru", uk: "/uk" }

const siteUrl = (locale: Locale, path: string): string => `${SITE_URL}${SITE_PATHS[locale]}/${path}`;

export const legalUrl = (locale: Locale, document: "terms" | "privacy"): string => siteUrl(locale, document);
export const newsUrl = (locale: Locale, slug: string): string => siteUrl(locale, `news/${slug}`);