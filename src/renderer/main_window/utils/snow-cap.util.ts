import { CapShape } from "@/shared/interfaces/holiday.interface";

const HILLS = [3, 12, 2, 11];
const DROPS = [35, 40, 34, 37];
const RISES = [27, 26, 28, 26];
const FRINGE_HILLS = [5.2, 2.3, 3.6, 4.5, 3.7, 4, 2.5, 4.3, 1.7];
const FRINGE_DROPS = [22.3, 22.6, 22.9, 21.7, 21.5, 22.8, 21.4, 21, 21.7, 20.8, 22.1, 21.2, 23.2, 23.4, 21.3];
const FRINGE_RISES = [16.5, 16.2, 16.8, 15.3, 15.2, 16.7, 15.8, 14.6, 16.8, 15.2, 15.8, 15.6, 15.8, 15.5, 15.4];
const ICICLES = [0.55, 1, 0.4, 0.75, 0.3, 0.9, 0.5];

const SIZES = {
	small: { corner: 12, part: 0.5, hillStep: 100, dropStep: 90, fringe: 0.8, icicleStep: 12, icicleBase: 13, icicleLength: 8, shade: 2 },
	medium: { corner: 14, part: 0.75, hillStep: 160, dropStep: 130, fringe: 1, icicleStep: 20, icicleBase: 17, icicleLength: 13, shade: 2 },
	large: { corner: 18, part: 1, hillStep: 180, dropStep: 170, fringe: 1, icicleStep: 26, icicleBase: 24, icicleLength: 16, shade: 4 }
}

export type SnowSize = keyof typeof SIZES;

interface Point {
	x: number;
	y: number;
}

const short = (value: number): number => Math.round(value * 10) / 10;

const waves = (from: Point, points: Point[]): string => points.map((point, index) => {
	const { x, y } = points[index - 1] ?? from;
	const middle = short((x + point.x) / 2);
	return `C${middle} ${short(y)} ${middle} ${short(point.y)} ${short(point.x)} ${short(point.y)}`;
}).join("");

const hillsOf = (start: number, length: number, step: number, heights: number[], last: number): Point[] => {
	const count = Math.max(1, Math.round(length / step));
	return Array.from({ length: count }, (_item, index) => ({
		x: start + length * (index + 1) / count,
		y: index === count - 1 ? last : heights[index % heights.length]
	}));
}

const dropsOf = (start: number, length: number, step: number, drops: number[], rises: number[], last: number): Point[] => {
	const count = 2 * Math.max(1, Math.round(length / step));
	return Array.from({ length: count }, (_item, index) => {
		const heights = index % 2 ? rises : drops;
		return { x: start - length * (index + 1) / count, y: index === count - 1 ? last : heights[Math.floor(index / 2) % heights.length] }
	});
}

const scaled = (heights: number[], part: number): number[] => heights.map(height => height * part);

const fringePath = (width: number, size: SnowSize): string => {
	const part = SIZES[size].fringe;
	const at = (value: number) => short(value * part);
	const [top, low, right] = [17, 32, 20].map(at);
	return [
		`M${at(3)} ${at(28)}C0 ${at(16)} ${at(5)} ${at(7)} ${top} ${at(5)}`,
		waves({ x: top, y: at(5) }, hillsOf(top, width - 2 * top, 90 * part, scaled(FRINGE_HILLS, part), at(5))),
		`C${width - at(5)} ${at(7)} ${width} ${at(16)} ${width - at(3)} ${at(28)}C${width - at(4)} ${at(32)} ${width - at(8)} ${at(32)} ${width - at(9)} ${at(27)}`,
		`C${width - at(10)} ${at(21)} ${width - at(14)} ${at(17)} ${width - right} ${at(17)}`,
		waves({ x: width - right, y: at(17) }, dropsOf(width - right, width - low - right, 42 * part, scaled(FRINGE_DROPS, part), scaled(FRINGE_RISES, part), at(16))),
		`C${at(18)} ${at(15)} ${at(10)} ${at(20)} ${at(9)} ${at(27)}C${at(8)} ${at(32)} ${at(4)} ${at(32)} ${at(3)} ${at(28)}Z`
	].join("");
}

const iciclesOf = (start: number, length: number, size: SnowSize): string => {
	const { icicleStep, icicleBase, icicleLength } = SIZES[size];
	const count = Math.max(1, Math.round(length / icicleStep));
	const step = length / count;
	return Array.from({ length: count }, (_item, index) => {
		const x = start - step * index;
		const tip = short(icicleBase + icicleLength * ICICLES[index % ICICLES.length]);
		const bend = short(icicleBase + 1);
		return `Q${short(x - step * 0.36)} ${bend} ${short(x - step / 2)} ${tip}Q${short(x - step * 0.64)} ${bend} ${short(x - step)} ${icicleBase}`;
	}).join("");
}

export const snowPath = (width: number, size: SnowSize, shape: CapShape): string => {
	if (shape === "fringe") return fringePath(width, size);
	const { corner, part, hillStep, dropStep, icicleBase } = SIZES[size];
	const isWave = shape === "wave";
	const [top, side] = [7 * part, 13 * part];
	const low = isWave ? 28 * part : icicleBase;
	const end = isWave ? 24 * part : icicleBase - 2;
	const tail = isWave ? 32 * part : icicleBase + 1;
	const length = width - 2 * corner;
	return [
		`M0 ${end}C0 ${side} ${corner * 0.4} ${top} ${corner} ${top}`,
		waves({ x: corner, y: top }, hillsOf(corner, length, hillStep, scaled(HILLS, part), top)),
		`C${width - corner * 0.4} ${top} ${width} ${side} ${width} ${end}`,
		`C${width} ${tail} ${width - corner * 0.45} ${low} ${width - corner} ${low}`,
		isWave
			? waves({ x: width - corner, y: low }, dropsOf(width - corner, length, dropStep, scaled(DROPS, part), scaled(RISES, part), low))
			: iciclesOf(width - corner, length, size),
		`C${corner * 0.45} ${low} 0 ${tail} 0 ${end}Z`
	].join("");
}

export const shadeOffset = (size: SnowSize): number => SIZES[size].shade;