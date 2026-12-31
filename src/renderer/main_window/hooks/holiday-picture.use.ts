import { HolidayPlace, imageOf } from "@pufferly/holiday";
import { holidaysApi } from "@/api/holidays.api";
import { useHoliday } from "@/renderer/main_window/context/holiday.context";
import { useRemoteImage } from "@/shared/hooks/remote-image.use";

export const useHolidayPicture = (place: HolidayPlace): string | null => (
	useRemoteImage(imageOf(useHoliday(), place), holidaysApi.getImage).image
);