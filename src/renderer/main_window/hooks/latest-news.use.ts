import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { newsApi } from "@/api/news.api";
import { useLive } from "@/renderer/main_window/context/live.context";
import { NewsCard } from "@/renderer/main_window/interfaces/news.interface";
import { Locale } from "@/shared/interfaces/localization.interface";

export const useLatestNews = (): NewsCard | null => {
	const { i18n } = useTranslation();
	const { status, topics } = useLive();
	const [latest, setLatest] = useState<NewsCard | null>(null);
	const locale = i18n.language as Locale;

	useEffect(() => {
		if (status === "connecting") return;
		let isActive = true;
		newsApi.getLatest(locale)
			.then(news => {
				if (isActive) setLatest(news);
			})
			.catch(() => undefined);
		return () => {
			isActive = false;
		}
	}, [locale, status, topics.news]);

	return latest;
}