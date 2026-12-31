const MEGABYTE = 1024 * 1024;
const GIGABYTE = MEGABYTE * 1024;

export const sizeText = (bytes: number, locale: string): string => {
	const isBig = bytes >= GIGABYTE;
	return new Intl.NumberFormat(locale, {
		style: "unit",
		unit: isBig ? "gigabyte" : "megabyte",
		maximumFractionDigits: isBig && bytes < GIGABYTE * 100 ? 1 : 0
	}).format(isBig ? bytes / GIGABYTE : Math.ceil(bytes / MEGABYTE));
}