import { useLayoutEffect, useRef } from "react";

const places = new Map<string, number>();

export const useScrollPlace = (name: string | null) => {
	const ref = useRef<HTMLElement>(null);

	useLayoutEffect(() => {
		const scroller = ref.current?.parentElement;
		if (!scroller) return;
		scroller.scrollTop = name ? places.get(name) ?? 0 : 0;
		const remember = () => {
			if (name) places.set(name, scroller.scrollTop);
		}
		scroller.addEventListener("scroll", remember, { passive: true });
		return () => scroller.removeEventListener("scroll", remember);
	}, [name]);

	return ref;
}