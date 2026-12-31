import { RefObject, useLayoutEffect, useState } from "react";

interface CapFit {
	width: number;
	radius: number;
}

export const useCapFit = (capRef: RefObject<Element | null>): CapFit | null => {
	const [fit, setFit] = useState<CapFit | null>(null);

	useLayoutEffect(() => {
		const card = capRef.current?.parentElement;
		if (!card) return;
		const measure = () => {
			const { clientWidth, clientHeight } = card;
			const radius = parseFloat(getComputedStyle(card).borderTopLeftRadius) || 0;
			setFit({ width: clientWidth, radius: Math.min(radius, clientWidth / 2, clientHeight / 2) });
		}
		const sizes = new ResizeObserver(measure);
		measure();
		sizes.observe(card);
		return () => sizes.disconnect();
	}, [capRef]);

	return fit;
}