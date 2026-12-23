import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { newsApi } from "@/api/news.api";
import { NEWS_FILTERS } from "@/renderer/main_window/constants/news.constant";
import { useLive } from "@/renderer/main_window/context/live.context";
import { rememberArticles } from "@/renderer/main_window/hooks/news-article.use";
import { NewsFeed, NewsFilter, NewsNotice } from "@/renderer/main_window/interfaces/news.interface";
import { withoutRepeats } from "@/renderer/main_window/utils/news.util";
import { Locale } from "@/shared/interfaces/localization.interface";

const EMPTY_FEED: NewsFeed = { status: "loading", notice: null, news: [], hasMore: false, pages: 1 }
const loadedFeeds = new Map<string, NewsFeed>();
const loadedNotices = new Map<Locale, NewsNotice | null>();

const feedKey = (locale: Locale, filter: NewsFilter) => `${locale}/${filter}`;

const knownFeed = (locale: Locale, filter: NewsFilter): NewsFeed => {
	const loaded = loadedFeeds.get(feedKey(locale, filter));
	if (loaded) return loaded;
	const all = loadedFeeds.get(feedKey(locale, "all"));
	if (!all) return EMPTY_FEED;
	return {
		...EMPTY_FEED,
		status: all.hasMore ? "loading" : "ready",
		news: all.news.filter(({ kind }) => kind === filter)
	}
}

const fetchFeed = async (locale: Locale, filter: NewsFilter, pages: number) => {
	const kind = filter === "all" ? null : filter;
	const loaded = await Promise.all(Array.from({ length: pages }, (_item, index) => newsApi.getPage(locale, kind, index + 1)));
	const news = withoutRepeats(loaded.flatMap(page => page.news));
	const { notice, hasMore } = loaded[loaded.length - 1];
	const feed: NewsFeed = { status: "ready", notice, news, hasMore, pages }
	rememberArticles(locale, news);
	return feed;
}

const preloadFilters = (locale: Locale) => {
	NEWS_FILTERS.filter(filter => !loadedFeeds.has(feedKey(locale, filter))).forEach(filter => {
		fetchFeed(locale, filter, 1)
			.then(feed => {
				const key = feedKey(locale, filter);
				if (!loadedFeeds.has(key)) loadedFeeds.set(key, feed);
			})
			.catch(() => undefined);
	});
}

export const useNewsFeed = (filter: NewsFilter) => {
	const { i18n } = useTranslation();
	const { status: liveStatus, topics } = useLive();
	const locale = i18n.language as Locale;
	const key = feedKey(locale, filter);
	const [shown, setShown] = useState({ key, feed: knownFeed(locale, filter) });
	const requestRef = useRef(0);
	const feed = shown.key === key ? shown.feed : knownFeed(locale, filter);

	const load = useCallback(async (pages: number) => {
		const request = ++requestRef.current;
		const known = knownFeed(locale, filter);
		const isRefresh = known.status === "ready" && pages <= known.pages;
		setShown({ key, feed: isRefresh ? known : { ...known, status: "loading" } });
		try {
			const ready = await fetchFeed(locale, filter, pages);
			if (request !== requestRef.current) return;
			loadedNotices.set(locale, ready.notice);
			loadedFeeds.set(key, ready);
			setShown({ key, feed: ready });
			if (filter === "all" && ready.hasMore) preloadFilters(locale);
		} catch {
			if (request === requestRef.current) setShown({ key, feed: isRefresh ? known : { ...known, status: "failed" } });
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
		notice: loadedNotices.get(locale) ?? null,
		retry: () => void load(feed.pages),
		loadNext: () => void load(feed.pages + 1)
	}
}