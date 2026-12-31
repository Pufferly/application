export const longDate = (language: string, date: number | string): string => (
	new Date(date).toLocaleDateString(language, { dateStyle: "long" }).replace(/\s[гр]\.$/, "")
);