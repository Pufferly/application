import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { newsApi } from "@/api/news.api";
import { useLive } from "@/renderer/main_window/context/live.context";
import { ApiError } from "@/renderer/main_window/interfaces/api-error.interface";
import { ArticleState, NewsArticle } from "@/renderer/main_window/interfaces/news.interface";
import { Locale } from "@/shared/interfaces/localization.interface";

const loadedArticles = new Map<string, NewsArticle>();

export const rememberArticles = (locale: Locale, articles: NewsArticle[]) => {
	articles.forEach(article => loadedArticles.set(`${locale}/${article.slug}`, article));
}

const knownState = (key: string): ArticleState => {
	const article = loadedArticles.get(key) ?? null;
	return { article, status: article ? "ready" : "loading" }
}

export const useNewsArticle = (slug: string | undefined) => {
	const { i18n } = useTranslation();
	const { status: liveStatus, topics } = useLive();
	const locale = i18n.language as Locale;
	const key = `${locale}/${slug}`;
	const [shown, setShown] = useState({ key, state: knownState(key) });
	const requestRef = useRef(0);

	const load = useCallback(async () => {
		if (!slug) return;
		const request = ++requestRef.current;
		setShown({ key, state: knownState(key) });
		try {
			const article = await newsApi.getArticle(slug, locale);
			if (request !== requestRef.current) return;
			loadedArticles.set(key, article);
			setShown({ key, state: { article, status: "ready" } });
		} catch (error) {
			if (request !== requestRef.current) return;
			const isMissing = (error as ApiError).code === "not-found";
			if (isMissing) loadedArticles.delete(key);
			const known = knownState(key);
			setShown({ key, state: known.article ? known : { article: null, status: isMissing ? "missing" : "failed" } });
		}
	}, [slug, key, locale]);

	useEffect(() => {
		if (liveStatus !== "connecting") void load();
		return () => {
			requestRef.current++;
		}
	}, [load, liveStatus, topics.news]);

	return { ...(shown.key === key ? shown.state : knownState(key)), retry: () => void load() }
}