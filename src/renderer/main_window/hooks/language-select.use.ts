import { KeyboardEvent, useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { languageApi } from "@/api/language.api";
import { LOCALES } from "@/shared/constants/localization.constant";
import { useCloseOutside } from "@/shared/hooks/close-outside.use";
import { Locale } from "@/shared/interfaces/localization.interface";
import { changeLocale } from "@/shared/utils/i18n.util";

export const useLanguageSelect = () => {
	const { i18n } = useTranslation();
	const ref = useRef<HTMLDivElement>(null);
	const [isOpen, setIsOpen] = useState(false);
	const [activeIndex, setActiveIndex] = useState(-1);
	const locale = i18n.language as Locale;
	const close = useCallback(() => setIsOpen(false), []);
	useCloseOutside(ref, isOpen, close);

	const open = () => {
		setActiveIndex(LOCALES.indexOf(locale));
		setIsOpen(true);
	}

	const toggle = () => {
		if (isOpen) {
			setIsOpen(false);
		} else {
			open();
		}
	}

	const select = (next: Locale) => {
		setIsOpen(false);
		if (next === locale) return;
		void changeLocale(i18n, next);
		void languageApi.set(next);
	}

	const onKeyDown = (event: KeyboardEvent) => {
		const last = LOCALES.length - 1;
		const opening: Record<string, () => void> = { ArrowDown: open, ArrowUp: open }
		const choosing: Record<string, () => void> = {
			ArrowDown: () => setActiveIndex(Math.min(activeIndex + 1, last)),
			ArrowUp: () => setActiveIndex(Math.max(activeIndex - 1, 0)),
			Home: () => setActiveIndex(0),
			End: () => setActiveIndex(last),
			Enter: () => select(LOCALES[activeIndex] ?? locale),
			" ": () => select(LOCALES[activeIndex] ?? locale),
			Escape: () => setIsOpen(false)
		}
		if (isOpen && event.key === "Tab") setIsOpen(false);
		const act = (isOpen ? choosing : opening)[event.key];
		if (!act) return;
		event.preventDefault();
		act();
	}

	return { ref, isOpen, activeIndex, locale, setActiveIndex, toggle, select, onKeyDown }
}