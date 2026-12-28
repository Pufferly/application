import { createContext, PropsWithChildren, useContext, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { holidaysApi } from "@/api/holidays.api";
import { useLive } from "@/renderer/main_window/context/live.context";
import { Holiday } from "@/shared/interfaces/holiday.interface";
import { holidayImage, readHolidays } from "@/shared/utils/holiday.util";
import { activeOf, endOf, untilTomorrow } from "@/shared/utils/holiday-dates.util";
import { showHolidayTheme } from "@/shared/utils/holiday-theme.util";

const HolidayContext = createContext<Holiday | null>(null);

export const HolidayProvider = ({ children }: PropsWithChildren) => {
	const { topics } = useLive();
	const [holidays, setHolidays] = useState(readHolidays);
	const [now, setNow] = useState(() => new Date());
	const holiday = useMemo(() => activeOf(holidays ?? [], now), [holidays, now]);

	useEffect(() => {
		let isActive = true;
		holidaysApi.getAll()
			.then(answer => {
				if (isActive) setHolidays(answer);
			})
			.catch(() => undefined);
		return () => {
			isActive = false;
		}
	}, [topics.holidays]);

	useLayoutEffect(() => {
		if (holidays) showHolidayTheme(holiday);
	}, [holidays, holiday]);

	useEffect(() => {
		if (!holidays) return;
		holidaysApi.setIcon(holidayImage(holiday, "site-icon"), holiday ? endOf(holiday, now) : 0).catch(() => undefined);
	}, [holidays, holiday, now]);

	useEffect(() => {
		const timer = window.setTimeout(() => setNow(new Date()), untilTomorrow(now));
		return () => window.clearTimeout(timer);
	}, [now]);

	return <HolidayContext.Provider value={holiday}>{children}</HolidayContext.Provider>;
}

HolidayProvider.displayName = "HolidayProvider";
export const useHoliday = (): Holiday | null => useContext(HolidayContext);