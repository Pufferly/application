import { Holiday } from "@/shared/interfaces/holiday.interface";

type HolidayDates = Pick<Holiday, "from" | "to">;

const twoDigits = (value: number): string => String(value).padStart(2, "0");

const dayOf = (date: Date): string => `${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`;

const isWithin = (day: string, { from, to }: HolidayDates): boolean => (
	from <= to ? day >= from && day <= to : day >= from || day <= to
);

const startOf = ({ from }: HolidayDates, now: Date): number => {
	const [month, day] = from.split("-").map(Number);
	return new Date(now.getFullYear() - (from > dayOf(now) ? 1 : 0), month - 1, day).getTime();
}

export const endOf = ({ to }: HolidayDates, now: Date): number => {
	const [month, day] = to.split("-").map(Number);
	return new Date(now.getFullYear() + (dayOf(now) > to ? 1 : 0), month - 1, day + 1).getTime();
}

export const activeOf = (holidays: Holiday[], now: Date): Holiday | null => (
	holidays.filter(holiday => isWithin(dayOf(now), holiday)).sort((first, second) => startOf(first, now) - startOf(second, now))[0] ?? null
);

export const untilTomorrow = (now: Date): number => (
	new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime()
);