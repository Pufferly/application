export const NEWS_KINDS = ["update", "event", "important"] as const;
export const NEWS_FILTERS = ["all", ...NEWS_KINDS] as const;
export const NEWS_GROUPS = [
	{ name: "week", days: 7 },
	{ name: "month", days: 30 },
	{ name: "earlier", days: Infinity }
] as const;
export const SKELETON_ROWS = [0, 1, 2, 3, 4] as const;