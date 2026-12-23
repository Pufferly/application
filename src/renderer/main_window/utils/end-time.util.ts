import { Locale } from "@/shared/interfaces/localization.interface";

interface EndTime {
	kind: "today" | "later";
	time: string;
}

const TIME: Intl.DateTimeFormatOptions = { hour: "numeric", minute: "2-digit" }
const DAY_AND_TIME: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", ...TIME }

export const endTimeOf = (end: Date, now: Date, locale: Locale): EndTime => {
	const isToday = end.toDateString() === now.toDateString();
	return {
		kind: isToday ? "today" : "later",
		time: new Intl.DateTimeFormat(locale, isToday ? TIME : DAY_AND_TIME).format(end)
	}
}