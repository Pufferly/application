import { invoke } from "@tauri-apps/api/core";
import { NewsArticle, NewsCard, NewsKind, NewsPage } from "@/renderer/main_window/interfaces/news.interface";
import { Locale } from "@/shared/interfaces/localization.interface";

export const newsApi = {
	getLatestUpdate: (locale: Locale) => invoke<NewsCard | null>("get_latest_update", { locale }),
	getPage: (locale: Locale, kind: NewsKind | null, number: number) => invoke<NewsPage>("get_news", { locale, kind, number }),
	getArticle: (slug: string, locale: Locale) => invoke<NewsArticle>("get_news_article", { slug, locale }),
	getImage: (path: string) => invoke<string>("get_news_image", { path }),
	getUnread: () => invoke<string[]>("get_unread_news"),
	markRead: (slugs: string[]) => invoke<string[]>("read_news", { slugs })
}