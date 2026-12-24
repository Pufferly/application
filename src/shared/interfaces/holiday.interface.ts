export type HolidayPlace = "site-icon" | "logo" | "mark" | "boat" | "effect" | "hat" | "bow";

export type EffectPlace = "home" | "window" | "bottom" | "menu" | "app-card" | "app-menu" | "support";

export type CapShape = "wave" | "fringe" | "icicles";
export type CapPlace = "window" | "account" | "news" | "player" | "packs" | "contacts" | "support";
export type OwnCapShape = `own-${string}`;
export type CapShapes = Record<CapPlace, CapShape | OwnCapShape | "none">;

export interface OwnCap {
	id: string;
	name: string;
	code: string;
}


export type HolidayOutfit = "hat" | "bow";

export interface OutfitSpot {
	size: number;
	x: number;
	y: number;
	turn: number;
}

export interface HolidayDecor {
	surface: "water" | "ice" | "own";
	water: string;
	deep: string;
	edge?: string | null;
	cap?: string | null;
	capShapes?: CapShapes | null;
	ownCaps?: OwnCap[] | null;
	codeColors?: Record<string, string> | null;
	outfits?: HolidayOutfit[] | null;
	hatSpot?: OutfitSpot | null;
	bowSpot?: OutfitSpot | null;
}

export interface HolidayEffect {
	kind: "none" | "snow" | "code";
	count: number;
	size: number;
	speed: number;
	sway: number;
	spin: number;
	way: "down" | "up" | "side";
	places: EffectPlace[];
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