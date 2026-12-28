import { holidaysApi } from "@/api/holidays.api";
import { Holiday, HolidayPlace } from "@/shared/interfaces/holiday.interface";
import { activeOf } from "@/shared/utils/holiday-dates.util";
import { showHolidayTheme } from "@/shared/utils/holiday-theme.util";
import { loadedImage, loadImage } from "@/shared/utils/remote-image.util";

const PICTURE_PLACES: HolidayPlace[] = ["logo", "mark", "boat", "effect", "hat", "bow"];
const LONGEST_WAIT = 500;

let savedHolidays: Holiday[] | null = null;

export const holidayImage = (holiday: Holiday | null, place: HolidayPlace): string | null => (
	holiday?.elements.find(element => element.place === place)?.image ?? null
);

export const readHolidays = (): Holiday[] | null => savedHolidays;

export const readHolidayPicture = (place: HolidayPlace): string | null => (
	loadedImage(holidayImage(activeOf(savedHolidays ?? [], new Date()), place))
);

const loadHoliday = async () => {
	savedHolidays = await holidaysApi.getAll();
	const holiday = activeOf(savedHolidays, new Date());
	showHolidayTheme(holiday);
	const paths = PICTURE_PLACES.flatMap(place => holidayImage(holiday, place) ?? []);
	await Promise.allSettled(paths.map(path => loadImage(path, holidaysApi.getImage)));
}

export const prepareHoliday = () => Promise.race([
	loadHoliday().catch(() => undefined),
	new Promise<void>(resolve => {
		window.setTimeout(resolve, LONGEST_WAIT);
	})
]);