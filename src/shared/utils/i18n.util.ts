import { createInstance, i18n } from "i18next";
import { initReactI18next } from "react-i18next";
import { Locale } from "@/shared/interfaces/localization.interface";

type Texts = Record<string, unknown>;
const TEXTS = import.meta.glob<Texts>("../../assets/locales/*.json", { import: "default" });

const loadTexts = (locale: Locale): Promise<Texts> => TEXTS[`../../assets/locales/${locale}.json`]();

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

export const changeLocale = async (instance: i18n, locale: Locale) => {
	instance.addResourceBundle(locale, "translation", await loadTexts(locale));
	await instance.changeLanguage(locale);
	document.documentElement.lang = locale;
}