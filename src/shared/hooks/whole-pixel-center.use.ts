import { useLayoutEffect, useRef } from "react";
import { toWholePixel } from "@/shared/utils/whole-pixel.util";

export const useWholePixelCenter = <T extends HTMLElement>() => {
	const ref = useRef<T>(null);

	useLayoutEffect(() => {
		const element = ref.current;
		const parent = element?.parentElement;
		if (!element || !parent) return;

		const place = () => {
			const space = getComputedStyle(parent);
			const { width, height } = getComputedStyle(element);
			element.style.left = `${toWholePixel((parseFloat(space.width) - parseFloat(width)) / 2)}px`;
			element.style.top = `${toWholePixel((parseFloat(space.height) - parseFloat(height)) / 2)}px`;
		}
		const observer = new ResizeObserver(place);

		place();
		observer.observe(element);
		observer.observe(parent);
		return () => observer.disconnect();
	}, []);

	return ref;
}