import { holidaysApi } from "@/api/holidays.api";
import { useHoliday } from "@/renderer/main_window/context/holiday.context";
import { useRemoteImage } from "@/shared/hooks/remote-image.use";
import { HolidayPlace } from "@/shared/interfaces/holiday.interface";
import { holidayImage } from "@/shared/utils/holiday.util";

export const useHolidayPicture = (place: HolidayPlace): string | null => (
	useRemoteImage(holidayImage(useHoliday(), place), holidaysApi.getImage).image
);