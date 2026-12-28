import { Locale } from "@/shared/interfaces/localization.interface";

export type MonthLength = "long" | "short";

const DAY = 24 * 60 * 60 * 1000;

const startOfDay = (date: Date): number => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

export const daysBetween = (date: Date, now: Date): number => Math.round((startOfDay(now) - startOfDay(date)) / DAY);

const calendarDate = (date: Date, now: Date, locale: Locale, month: MonthLength): string => {
	const isThisYear = date.getFullYear() === now.getFullYear();
	const parts = new Intl.DateTimeFormat(locale, { day: "numeric", month, ...(!isThisYear && { year: "numeric" }) }).formatToParts(date);
	const yearIndex = parts.findIndex(({ type }) => type === "year");
	return parts.slice(0, isThisYear ? undefined : yearIndex + 1).map(({ value }) => value).join("");
}

export const dayOf = (date: Date, now: Date, locale: Locale, month: MonthLength = "long"): string => {
	const days = daysBetween(date, now);
	if (days !== 0 && days !== 1) return calendarDate(date, now, locale, month);
	return new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(-days, "day");
}

export const timeOf = (date: Date, locale: Locale): string => new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" }).format(date);