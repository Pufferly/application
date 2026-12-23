import { NEWS_FILTERS, NEWS_GROUPS, NEWS_KINDS } from "@/renderer/main_window/constants/news.constant";
import { Locale } from "@/shared/interfaces/localization.interface";

export type NewsKind = typeof NEWS_KINDS[number];
export type NewsFilter = typeof NEWS_FILTERS[number];

export interface NewsCard {
	slug: string;
	kind: NewsKind;
	version: string | null;
	image: string | null;
	publishedAt: string;
	locale: Locale;
	title: string;
	summary: string;
}

export interface NewsArticle extends NewsCard {
	text: string;
}

export interface NewsPage {
	news: NewsCard[];
	hasMore: boolean;
}

export interface NewsFeed extends NewsPage {
	status: "loading" | "ready" | "failed";
	pages: number;
}

export interface NewsGroup {
	name: typeof NEWS_GROUPS[number]["name"];
	news: NewsCard[];
}

export interface ArticleState {
	article: NewsArticle | null;
	status: "loading" | "ready" | "failed" | "missing";
}

export interface NewsRouteState {
	slug: string;
}