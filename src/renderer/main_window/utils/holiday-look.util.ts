import { capAt, CapPlace, darken, decorOf, effectOf, EffectPlace, Holiday, HolidayOutfit, lighten, mixColors, outfitsOf, PlacedCap, ShownEffect } from "@pufferly/holiday";
import { CSSProperties } from "react";

const NO_OUTFITS: HolidayOutfit[] = [];
const NO_EFFECT: ShownEffect = { isPlain: false, effect: null }
const NO_LOOK = {
	isWinter: false,
	hasFloes: false,
	edgeColor: null,
	outfits: NO_OUTFITS,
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
	const { isPlain, effect } = effectOf(holiday);
	return { isPlain, effect: effect?.kind === "snow" && effect.places.includes(place) ? effect : null }
}

export const holidayCap = (holiday: Holiday | null, place: CapPlace): PlacedCap | null => {
	const decor = holiday && decorOf(holiday);
	return decor && decor.surface !== "own" ? capAt(decor, place) : null;
}

export const holidayLook = (holiday: Holiday | null) => {
	if (!holiday) return NO_LOOK;
	const { surface, edge } = decorOf(holiday);
	return {
		isWinter: holiday.theme === "winter",
		hasFloes: surface === "ice",
		edgeColor: surface === "own" ? null : edge ?? null,
		outfits: outfitsOf(holiday),
		colors: seaColors(holiday)
	}
}