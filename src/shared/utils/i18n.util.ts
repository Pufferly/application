import { createInstance, i18n } from "i18next";
import { initReactI18next } from "react-i18next";
import { DEFAULT_LOCALE, LOCALES } from "@/shared/constants/localization.constant";
import { Locale } from "@/shared/interfaces/localization.interface";

type Texts = Record<string, unknown>;
const TEXTS = import.meta.glob<Texts>("../../assets/locales/*.json", { import: "default" });

const loadTexts = (locale: Locale): Promise<Texts> => TEXTS[`../../assets/locales/${locale}.json`]();
const localeFrom = (language: string): Locale | undefined => LOCALES.find(locale => locale === language.slice(0, 2).toLowerCase());
export const preferredLocale = (): Locale => navigator.languages.map(localeFrom).find(Boolean) ?? DEFAULT_LOCALE;

export const createI18n = async (locale: Locale): Promise<i18n> => {
	const translation = await loadTexts(locale);
	const instance = createInstance();
	await instance.use(initReactI18next).init({
		lng: locale,
		resources: { [locale]: { translation } },
		interpolation: { escapeValue: false }
	});
	document.documentElement.lang = locale;
	return instance;
}