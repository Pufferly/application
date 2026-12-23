import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { newsApi } from "@/api/news.api";
import { useLive } from "@/renderer/main_window/context/live.context";
import { NewsFeed, NewsFilter } from "@/renderer/main_window/interfaces/news.interface";
import { withoutRepeats } from "@/renderer/main_window/utils/news.util";
import { Locale } from "@/shared/interfaces/localization.interface";

const EMPTY_FEED: NewsFeed = { status: "loading", news: [], hasMore: false, pages: 1 }
const loadedFeeds = new Map<string, NewsFeed>();

export const useNewsFeed = (filter: NewsFilter) => {
	const { i18n } = useTranslation();
	const { status: liveStatus, topics } = useLive();
	const locale = i18n.language as Locale;
	const key = `${locale}/${filter}`;
	const [shown, setShown] = useState({ key, feed: loadedFeeds.get(key) ?? EMPTY_FEED });
	const requestRef = useRef(0);
	const feed = shown.key === key ? shown.feed : loadedFeeds.get(key) ?? EMPTY_FEED;

	const load = useCallback(async (pages: number) => {
		const request = ++requestRef.current;
		const known = loadedFeeds.get(key) ?? EMPTY_FEED;
		setShown({ key, feed: { ...known, status: "loading" } });
		try {
			const kind = filter === "all" ? null : filter;
			const loaded = await Promise.all(Array.from({ length: pages }, (_item, index) => newsApi.getPage(locale, kind, index + 1)));
			if (request !== requestRef.current) return;
			const news = withoutRepeats(loaded.flatMap(page => page.news));
			const ready: NewsFeed = { status: "ready", news, hasMore: loaded[loaded.length - 1].hasMore, pages }
			loadedFeeds.set(key, ready);
			setShown({ key, feed: ready });
		} catch {
			if (request === requestRef.current) setShown({ key, feed: { ...known, status: "failed" } });
		}
	}, [key, filter, locale]);

	useEffect(() => {
		if (liveStatus !== "connecting") void load(loadedFeeds.get(key)?.pages ?? 1);
		return () => {
			requestRef.current++;
		}
	}, [load, key, liveStatus, topics.news]);

	return {
		feed,
		retry: () => void load(feed.pages),
		loadNext: () => void load(feed.pages + 1)
	}
}