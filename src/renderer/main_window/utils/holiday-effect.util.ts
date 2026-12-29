import { HolidayEffect } from "@/shared/interfaces/holiday.interface";

const PARTICLE_COLOR = "#FFFFFF";
const PARTICLE_PART = 0.75;
const LONGEST_FRAME = 0.1;
const CALM_TIME = 3;
const ALONG_STEP = 0.7548776662;
const ACROSS_STEP = 0.569840291;

interface EffectProgress {
	time: number;
	travel: number;
	angle: number;
}

export const NEW_PROGRESS: EffectProgress = { time: CALM_TIME, travel: 0, angle: 0 }

const partOf = (index: number, step: number): number => (index + 1) * step % 1;

const pictureOf = async (url: string): Promise<HTMLImageElement | null> => {
	const picture = new Image();
	picture.src = url;
	return picture.decode().then(() => picture, () => null);
}

const spriteOf = ({ size }: HolidayEffect, picture: HTMLImageElement | null, ratio: number): HTMLCanvasElement => {
	const sprite = document.createElement("canvas");
	const side = Math.ceil(size * ratio);
	sprite.width = side;
	sprite.height = side;
	const context = sprite.getContext("2d");
	if (!context) return sprite;
	if (picture) {
		const scale = side / Math.max(picture.naturalWidth, picture.naturalHeight);
		const width = picture.naturalWidth * scale;
		const height = picture.naturalHeight * scale;
		context.imageSmoothingQuality = "high";
		context.drawImage(picture, (side - width) / 2, (side - height) / 2, width, height);
	} else {
		context.fillStyle = PARTICLE_COLOR;
		context.arc(side / 2, side / 2, side * PARTICLE_PART / 2, 0, 2 * Math.PI);
		context.fill();
	}
	return sprite;
}

const drawEffect = (canvas: HTMLCanvasElement, sprite: HTMLCanvasElement, effect: HolidayEffect, { time, travel, angle }: EffectProgress) => {
	const context = canvas.getContext("2d");
	if (!context) return;
	const { count, size, sway, way } = effect;
	const ratio = window.devicePixelRatio;
	const width = canvas.width / ratio;
	const height = canvas.height / ratio;
	const [length, breadth] = way === "side" ? [width, height] : [height, width];
	context.clearRect(0, 0, canvas.width, canvas.height);
	context.imageSmoothingQuality = "high";
	for (let index = 0; index < count; index++) {
		const pace = 0.7 + index * 7 % 10 / 16;
		const side = size * (0.6 + index * 3 % 5 / 10);
		const along = (partOf(index, ALONG_STEP) * (length + 2 * size) + travel * pace) % (length + 2 * size) - size;
		const across = partOf(index, ACROSS_STEP) * breadth + Math.sin(time * 1.2 + index * 2) * sway / 4;
		const [left, top] = way === "side" ? [along, across] : [across, way === "up" ? height - along : along];
		context.setTransform(ratio, 0, 0, ratio, left * ratio, top * ratio);
		context.rotate((index % 2 ? angle : -angle) * Math.PI / 180);
		context.globalAlpha = 0.5 + index * 3 % 5 / 10;
		context.drawImage(sprite, -side / 2, -side / 2, side, side);
	}
	context.resetTransform();
	context.globalAlpha = 1;
}

export const playEffect = (canvas: HTMLCanvasElement, effect: HolidayEffect, image: string | null, progress: EffectProgress): () => void => {
	const isCalm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
	let sprite: HTMLCanvasElement | null = null;
	let isSeen = false;
	let isStopped = false;
	let frame = 0;
	let last = 0;

	const show = (now: number) => {
		if (!sprite) return;
		const passed = last ? Math.min((now - last) / 1000, LONGEST_FRAME) : 0;
		last = now;
		progress.time += passed;
		progress.travel += passed * effect.speed;
		progress.angle += passed * effect.spin;
		drawEffect(canvas, sprite, effect, progress);
		frame = isSeen && !isCalm ? window.requestAnimationFrame(show) : 0;
	}

	const start = () => {
		window.cancelAnimationFrame(frame);
		last = 0;
		if (isSeen) frame = window.requestAnimationFrame(show);
	}

	const sizes = new ResizeObserver(() => {
		const width = Math.round(canvas.clientWidth * window.devicePixelRatio);
		const height = Math.round(canvas.clientHeight * window.devicePixelRatio);
		if (canvas.width !== width) canvas.width = width;
		if (canvas.height !== height) canvas.height = height;
		start();
	});

	const views = new IntersectionObserver(entries => {
		isSeen = entries.some(({ isIntersecting }) => isIntersecting);
		start();
	});

	const prepare = async () => {
		const picture = image ? await pictureOf(image) : null;
		if (isStopped) return;
		sprite = spriteOf(effect, picture, window.devicePixelRatio);
		sizes.observe(canvas);
		views.observe(canvas);
	}

	void prepare();

	return () => {
		isStopped = true;
		window.cancelAnimationFrame(frame);
		sizes.disconnect();
		views.disconnect();
	}
}