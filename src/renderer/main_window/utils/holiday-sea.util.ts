import { CSSProperties } from "react";
import { Holiday, HolidayPlace } from "@/renderer/main_window/interfaces/holiday.interface";
import { darken, lighten, mixColors } from "@/renderer/main_window/utils/color.util";

const SNOW_COLOR = "#FFFFFF";

export const holidayImage = (holiday: Holiday | null, place: HolidayPlace): string | null => (
	holiday?.elements.find(element => element.place === place)?.image ?? null
);

const seaColors = ({ decor }: Holiday): CSSProperties | undefined => decor ? {
	"--base-color-sea": darken(mixColors(decor.water, decor.deep, 0.5), 0.14),
	"--base-color-sea-deep": darken(decor.deep, 0.14),
	"--base-color-sea-shade": darken(decor.deep, 0.55),
	"--base-color-bubble-shine": lighten(decor.water, 0.7)
} as CSSProperties : undefined;

export const holidaySea = (holiday: Holiday | null) => {
	if (!holiday) return { isWinter: false, hasFloes: false, hasSnow: false, capColor: null, colors: undefined }
	const { theme, decor, effect } = holiday;
	const isWinter = theme === "winter";
	return {
		isWinter,
		hasFloes: decor ? decor.surface === "ice" : isWinter,
		hasSnow: effect ? effect.kind === "snow" && effect.places.includes("home") : isWinter && !holidayImage(holiday, "effect"),
		capColor: decor ? decor.cap ?? null : isWinter ? SNOW_COLOR : null,
		colors: seaColors(holiday)
	}
}