import { NEWS_GROUPS } from "@/renderer/main_window/constants/news.constant";
import { NewsArticle, NewsCard, NewsGroup } from "@/renderer/main_window/interfaces/news.interface";
import { dayOf, daysBetween, MonthLength, timeOf } from "@/renderer/main_window/utils/calendar.util";
import { Locale } from "@/shared/interfaces/localization.interface";

const capitalized = (text: string, locale: Locale): string => text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);

export const newsDate = (publishedAt: string, now: Date, locale: Locale, month?: MonthLength): string => (
	capitalized(dayOf(new Date(publishedAt), now, locale, month), locale)
);

export const newsTime = (publishedAt: string, locale: Locale): string => timeOf(new Date(publishedAt), locale);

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