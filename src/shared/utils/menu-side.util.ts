const EDGE_DISTANCE = 16;

export const opensUp = (anchor: HTMLElement | null, menuHeight: number): boolean => {
	if (!anchor) return false;
	const { top, bottom } = anchor.getBoundingClientRect();
	const below = window.innerHeight - bottom;
	return below < menuHeight + EDGE_DISTANCE && top > below;
}