const TOUCH_DEPTH = 8;
const USUAL_RADIUS = 12;

const touchOf = (radius: number): number => (
	radius > TOUCH_DEPTH ? radius - Math.sqrt(radius ** 2 - (radius - TOUCH_DEPTH) ** 2) : 0
);

export const cornerShift = (radius: number): number => Math.round((touchOf(radius) - touchOf(USUAL_RADIUS)) * 10) / 10;