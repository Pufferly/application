import { channelsOf, Holiday, shadesOf } from "@pufferly/holiday";

const accentsOf = (color: string): Record<string, string> => {
	const [accent, mid, light] = shadesOf(color);
	return {
		"--base-color-accent": accent,
		"--base-color-accent-rgb": channelsOf(accent).join(", "),
		"--base-color-accent-mid": mid,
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