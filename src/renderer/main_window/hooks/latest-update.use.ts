import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { newsApi } from "@/api/news.api";
import { useLive } from "@/renderer/main_window/context/live.context";
import { NewsCard } from "@/renderer/main_window/interfaces/news.interface";
import { Locale } from "@/shared/interfaces/localization.interface";

interface LatestUpdate {
	news: NewsCard | null;
	state: "loading" | "ready" | "failed";
}

export const useLatestUpdate = (): LatestUpdate => {
	const { i18n } = useTranslation();
	const { status, topics } = useLive();
	const [latest, setLatest] = useState<LatestUpdate>({ news: null, state: "loading" });
	const locale = i18n.language as Locale;

	useEffect(() => {
		if (status === "connecting") return;
		let isActive = true;
		newsApi.getLatestUpdate(locale)
			.then(news => {
				if (isActive) setLatest({ news, state: "ready" });
			})
			.catch(() => {
				if (isActive) setLatest(({ news }) => ({ news, state: "failed" }));
			});
		return () => {
			isActive = false;
		}
	}, [locale, status, topics.news]);

	return latest;
}