const BYTES_PER_MB = 1024 * 1024;

export const compactNumberOf = (value: number, language: string): string => (
	new Intl.NumberFormat(language, { notation: "compact", maximumFractionDigits: 1 }).format(value)
);

export const megabytesOf = (bytes: number, language: string): string => new Intl.NumberFormat(language).format(Math.round(bytes / BYTES_PER_MB));