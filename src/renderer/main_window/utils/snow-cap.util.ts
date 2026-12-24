const TOPS = [5.2, 2.3, 3.6, 4.5, 3.7, 4, 2.5, 4.3, 1.7];
const DROPS = [22.3, 22.6, 22.9, 21.7, 21.5, 22.8, 21.4, 21, 21.7, 20.8, 22.1, 21.2, 23.2, 23.4, 21.3];
const RISES = [16.5, 16.2, 16.8, 15.3, 15.2, 16.7, 15.8, 14.6, 16.8, 15.2, 15.8, 15.6, 15.8, 15.5, 15.4];
const TOP_STEP = 90;
const WAVE_STEP = 42;
const START = 17;
const LOW_START = 32;
const LOW_END = 20;

interface Point {
	x: number;
	y: number;
}

const short = (value: number): number => Math.round(value * 10) / 10;

const waves = (from: Point, points: Point[]): string => points.map((point, index) => {
	const { x, y } = points[index - 1] ?? from;
	const middle = short((x + point.x) / 2);
	return `C${middle} ${y} ${middle} ${point.y} ${short(point.x)} ${point.y}`;
}).join("");

export const snowCapPath = (width: number): string => {
	const topLength = width - 2 * START;
	const topCount = Math.max(1, Math.round(topLength / TOP_STEP));
	const tops = Array.from({ length: topCount }, (_item, index) => ({
		x: START + topLength * (index + 1) / topCount,
		y: index === topCount - 1 ? 5 : TOPS[index % TOPS.length]
	}));
	const lowLength = width - LOW_START - LOW_END;
	const lowCount = 2 * Math.max(1, Math.round(lowLength / WAVE_STEP));
	const lows = Array.from({ length: lowCount }, (_item, index) => {
		const wave = Math.floor(index / 2);
		const heights = index % 2 ? RISES : DROPS;
		return { x: width - LOW_END - lowLength * (index + 1) / lowCount, y: index === lowCount - 1 ? 16 : heights[wave % heights.length] }
	});
	return [
		"M3 28C0 16 5 7 17 5",
		waves({ x: START, y: 5 }, tops),
		`C${width - 5} 7 ${width} 16 ${width - 3} 28C${width - 4} 32 ${width - 8} 32 ${width - 9} 27C${width - 10} 21 ${width - 14} 17 ${width - LOW_END} 17`,
		waves({ x: width - LOW_END, y: 17 }, lows),
		"C18 15 10 20 9 27C8 32 4 32 3 28Z"
	].join("");
}