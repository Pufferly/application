import { ANCHOR_DISTANCE, ARROW_EDGE_DISTANCE, ARROW_WIDTH, BORDER_WIDTH, EDGE_DISTANCE } from "@/shared/constants/tooltip.constant";
import { TooltipPosition } from "@/shared/interfaces/tooltip.interface";

const clamp = (value: number, min: number, max: number): number => Math.min(Math.max(value, min), Math.max(min, max));

export const positionOf = (anchor: DOMRect, tooltip: HTMLElement): TooltipPosition => {
	const shownWidth = tooltip.style.width;
	tooltip.style.width = "";
	const height = tooltip.offsetHeight;
	const width = Math.ceil(parseFloat(getComputedStyle(tooltip).width));
	tooltip.style.width = shownWidth;
	const { clientWidth: windowWidth, clientHeight: windowHeight } = document.documentElement;
	const center = anchor.left + anchor.width / 2;
	const left = Math.round(clamp(center - width / 2, EDGE_DISTANCE, windowWidth - EDGE_DISTANCE - width));
	const topAbove = anchor.top - ANCHOR_DISTANCE - height;
	const topBelow = anchor.bottom + ANCHOR_DISTANCE;
	const isAbove = topAbove >= EDGE_DISTANCE || topAbove >= windowHeight - topBelow - height;
	const arrowLeft = clamp(center - left - ARROW_WIDTH / 2, ARROW_EDGE_DISTANCE, width - ARROW_EDGE_DISTANCE - ARROW_WIDTH);
	return {
		left,
		top: Math.round(isAbove ? topAbove : topBelow),
		width,
		arrowLeft: Math.round(arrowLeft) - BORDER_WIDTH,
		placement: isAbove ? "top" : "bottom"
	}
}