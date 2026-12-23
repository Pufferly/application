import { Locale } from "@/shared/interfaces/localization.interface";

interface EndTime {
	kind: "today" | "later";
	time: string;
}

const TIME: Intl.DateTimeFormatOptions = { hour: "numeric", minute: "2-digit" }
const DAY_AND_TIME: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", ...TIME }
const DAY: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }

const isSameDay = (end: Date, now: Date): boolean => end.toDateString() === now.toDateString();

export const shortEndTimeOf = (end: Date, now: Date, locale: Locale): string | null => (
	end > now ? new Intl.DateTimeFormat(locale, isSameDay(end, now) ? TIME : DAY).format(end) : null
);

export const endTimeOf = (end: Date, now: Date, locale: Locale): EndTime => {
	const isToday = isSameDay(end, now);
	return {
		kind: isToday ? "today" : "later",
		time: new Intl.DateTimeFormat(locale, isToday ? TIME : DAY_AND_TIME).format(end)
	}
}