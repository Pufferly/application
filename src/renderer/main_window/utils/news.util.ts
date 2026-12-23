import { NEWS_GROUPS } from "@/renderer/main_window/constants/news.constant";
import { NewsArticle, NewsCard, NewsGroup } from "@/renderer/main_window/interfaces/news.interface";
import { Locale } from "@/shared/interfaces/localization.interface";

const DAY = 24 * 60 * 60 * 1000;

const startOfDay = (date: Date): number => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

const daysBetween = (date: Date, now: Date): number => Math.round((startOfDay(now) - startOfDay(date)) / DAY);

const capitalized = (text: string, locale: Locale): string => text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);

const calendarDate = (date: Date, now: Date, locale: Locale, month: "long" | "short"): string => {
	const isThisYear = date.getFullYear() === now.getFullYear();
	const parts = new Intl.DateTimeFormat(locale, { day: "numeric", month, ...(!isThisYear && { year: "numeric" }) }).formatToParts(date);
	const yearIndex = parts.findIndex(({ type }) => type === "year");
	return parts.slice(0, isThisYear ? undefined : yearIndex + 1).map(({ value }) => value).join("");
}

export const newsDate = (publishedAt: string, now: Date, locale: Locale, month: "long" | "short" = "long"): string => {
	const date = new Date(publishedAt);
	const days = daysBetween(date, now);
	if (days !== 0 && days !== 1) return calendarDate(date, now, locale, month);
	return capitalized(new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(-days, "day"), locale);
}

export const newsTime = (publishedAt: string, locale: Locale): string => (
	new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" }).format(new Date(publishedAt))
);

export const newsGroupsOf = (news: NewsCard[], now: Date): NewsGroup[] => {
	const groupOf = ({ publishedAt }: NewsCard) => {
		const days = daysBetween(new Date(publishedAt), now);
		return NEWS_GROUPS.find(group => days < group.days)?.name;
	}
	return NEWS_GROUPS
		.map(({ name }) => ({ name, news: news.filter(card => groupOf(card) === name) }))
		.filter(group => group.news.length > 0);
}

export const withoutRepeats = (news: NewsArticle[]): NewsArticle[] => [...new Map(news.map(card => [card.slug, card])).values()];