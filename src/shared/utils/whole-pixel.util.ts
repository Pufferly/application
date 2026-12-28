const LAYOUT_STEPS = 64;

export const toWholePixel = (position: number): number => {
	const shift = Math.round(position * devicePixelRatio) / devicePixelRatio - position;
	return Math.ceil(shift * LAYOUT_STEPS) / LAYOUT_STEPS;
}