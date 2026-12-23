import { useLayoutEffect, useRef } from "react";

const LAYOUT_STEPS = 64;

const toWholePixel = (free: number): string => {
	const offset = free / 2;
	const shift = Math.round(offset * devicePixelRatio) / devicePixelRatio - offset;
	return `${Math.ceil(shift * LAYOUT_STEPS) / LAYOUT_STEPS}px`;
}

export const useWholePixelCenter = <T extends HTMLElement>() => {
	const ref = useRef<T>(null);

	useLayoutEffect(() => {
		const element = ref.current;
		const parent = element?.parentElement;
		if (!element || !parent) return;

		const place = () => {
			const space = getComputedStyle(parent);
			const { width, height } = getComputedStyle(element);
			element.style.left = toWholePixel(parseFloat(space.width) - parseFloat(width));
			element.style.top = toWholePixel(parseFloat(space.height) - parseFloat(height));
		}
		const observer = new ResizeObserver(place);

		place();
		observer.observe(element);
		observer.observe(parent);
		return () => observer.disconnect();
	}, []);

	return ref;
}