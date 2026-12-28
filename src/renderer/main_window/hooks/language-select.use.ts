import { useTranslation } from "react-i18next";
import { languageApi } from "@/api/language.api";
import { LOCALES } from "@/shared/constants/localization.constant";
import { useSelect } from "@/shared/hooks/base-widget/select.use";
import { Locale } from "@/shared/interfaces/localization.interface";
import { changeLocale } from "@/shared/utils/i18n.util";

export const useLanguageSelect = () => {
	const { i18n } = useTranslation();
	const locale = i18n.language as Locale;

	const change = (next: Locale) => {
		void changeLocale(i18n, next);
		void languageApi.set(next);
	}

	return { locale, ...useSelect(LOCALES, locale, change) }
}