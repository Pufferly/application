export const channelsOf = (color: string): number[] => [1, 3, 5].map(index => parseInt(color.slice(index, index + 2), 16));

const hexOf = (channels: number[]): string => `#${channels.map(value => Math.round(value).toString(16).padStart(2, "0")).join("")}`;

export const mixColors = (color: string, other: string, part: number): string => {
	const added = channelsOf(other);
	return hexOf(channelsOf(color).map((value, index) => value + (added[index] - value) * part));
}

export const lighten = (color: string, part: number): string => mixColors(color, "#FFFFFF", part);

export const darken = (color: string, part: number): string => mixColors(color, "#000000", part);