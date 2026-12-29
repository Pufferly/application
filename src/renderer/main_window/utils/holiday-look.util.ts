import { CSSProperties } from "react";
import { ownCapImage } from "@/renderer/main_window/utils/code-colors.util";
import { CapPlace, CapShape, CapShapes, EffectPlace, Holiday, HolidayEffect, HolidayOutfit, OutfitSpot } from "@/shared/interfaces/holiday.interface";
import { darken, lighten, mixColors } from "@/shared/utils/color.util";
import { holidayImage } from "@/shared/utils/holiday.util";

interface HolidayCap {
	color: string;
	shape: CapShape | null;
	image: string | null;
}

interface ShownEffect {
	isPlain: boolean;
	effect: HolidayEffect | null;
}

const WINTER_COLOR = "#FFFFFF";
const USUAL_CAPS: CapShapes = { window: "fringe", account: "fringe", news: "wave", player: "none", packs: "none", contacts: "none", support: "fringe" }
const USUAL_SPOTS: Record<HolidayOutfit, OutfitSpot> = {
	hat: { size: 48, x: 42, y: 21, turn: 0 },
	bow: { size: 37, x: 68, y: 27, turn: 0 }
}
const OUTFITS: HolidayOutfit[] = ["hat", "bow"];
const NO_OUTFITS: HolidayOutfit[] = [];
const USUAL_EFFECT: HolidayEffect = { kind: "snow", count: 44, size: 6, speed: 22, sway: 20, spin: 0, way: "down", places: ["app-card", "app-menu"] }
const NO_EFFECT: ShownEffect = { isPlain: false, effect: null }
const NO_LOOK = {
	isWinter: false,
	hasFloes: false,
	edgeColor: null,
	outfits: NO_OUTFITS,
	spots: USUAL_SPOTS,
	colors: undefined
}

const seaColors = ({ decor }: Holiday): CSSProperties | undefined => decor ? {
	"--base-color-sea": darken(mixColors(decor.water, decor.deep, 0.5), 0.14),
	"--base-color-sea-deep": darken(decor.deep, 0.14),
	"--base-color-sea-shade": darken(decor.deep, 0.55),
	"--base-color-bubble-shine": lighten(decor.water, 0.7)
} as CSSProperties : undefined;

export const holidayEffect = (holiday: Holiday | null, place: EffectPlace): ShownEffect => {
	if (!holiday) return NO_EFFECT;
	const { theme, effect, elements } = holiday;
	if (effect) return { isPlain: false, effect: effect.kind === "snow" && effect.places.includes(place) ? effect : null }
	if (theme !== "winter") return NO_EFFECT;
	const hasPicture = elements.some(element => element.place === "effect");
	return { isPlain: !hasPicture, effect: hasPicture ? USUAL_EFFECT : null }
}

export const holidayCap = (holiday: Holiday | null, place: CapPlace): HolidayCap | null => {
	if (!holiday) return null;
	const { theme, decor } = holiday;
	const usualColor = theme === "winter" ? WINTER_COLOR : null;
	const color = decor ? decor.cap : usualColor;
	const shape = { ...USUAL_CAPS, ...decor?.capShapes }[place];
	if (!color || shape === "none") return null;
	if (shape === "wave" || shape === "fringe" || shape === "icicles") return { color, shape, image: null }
	const own = decor?.ownCaps?.find(({ id }) => id === shape);
	return own ? { color, shape: null, image: `data:image/svg+xml,${encodeURIComponent(ownCapImage(own.code, decor?.codeColors))}` } : null;
}

export const holidayLook = (holiday: Holiday | null) => {
	if (!holiday) return NO_LOOK;
	const { theme, decor } = holiday;
	const isWinter = theme === "winter";
	return {
		isWinter,
		hasFloes: decor ? decor.surface === "ice" : isWinter,
		edgeColor: decor ? decor.edge ?? null : isWinter ? WINTER_COLOR : null,
		outfits: decor?.outfits ?? OUTFITS.filter(outfit => isWinter || holidayImage(holiday, outfit)),
		spots: { hat: decor?.hatSpot ?? USUAL_SPOTS.hat, bow: decor?.bowSpot ?? USUAL_SPOTS.bow },
		colors: seaColors(holiday)
	}
}