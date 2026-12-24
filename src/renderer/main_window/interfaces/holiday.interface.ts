export type HolidayPlace = "site-icon" | "logo" | "mark" | "boat" | "effect";

export interface HolidayDecor {
	surface: "water" | "ice" | "own";
	water: string;
	deep: string;
	cap?: string | null;
}

export interface HolidayEffect {
	kind: "none" | "snow" | "code";
	places: ("home" | "window" | "bottom" | "menu")[];
}

export interface Holiday {
	from: string;
	to: string;
	theme: "winter" | null;
	color: string | null;
	decor: HolidayDecor | null;
	effect: HolidayEffect | null;
	elements: { place: HolidayPlace; image: string }[];
}