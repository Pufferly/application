import { Holiday } from "@/shared/interfaces/holiday.interface";
import { channelsOf, lighten } from "@/shared/utils/color.util";

const MID_PART = 0.25;
const LIGHT_PART = 0.45;

const accentsOf = (color: string): Record<string, string> => {
	const light = lighten(color, LIGHT_PART);
	return {
		"--base-color-accent": color,
		"--base-color-accent-rgb": channelsOf(color).join(", "),
		"--base-color-accent-mid": lighten(color, MID_PART),
		"--base-color-accent-light": light,
		"--base-color-accent-light-rgb": channelsOf(light).join(", ")
	}
}

export const showHolidayTheme = (holiday: Holiday | null) => {
	const { style, dataset } = document.documentElement;
	const accents = holiday?.color ? accentsOf(holiday.color) : null;
	dataset.look = holiday?.theme ?? "usual";
	Object.keys(accentsOf("#000000")).forEach(name => {
		if (accents) {
			style.setProperty(name, accents[name]);
		} else {
			style.removeProperty(name);
		}
	});
}