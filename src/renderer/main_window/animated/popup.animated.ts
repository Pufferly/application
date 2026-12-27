import { Variants } from "framer-motion";

const TRANSITION = { duration: 0.2, ease: "easeOut" } as const;

export const popupBackdropAnimated: Variants = {
	initial: {
		opacity: 0
	},
	animate: {
		opacity: 1,
		transition: TRANSITION
	},
	exit: {
		opacity: 0,
		transition: TRANSITION
	}
}

export const popupCardAnimated: Variants = {
	initial: {
		opacity: 0,
		y: 8,
		scale: 0.98
	},
	animate: {
		opacity: 1,
		y: 0,
		scale: 1,
		transition: TRANSITION
	},
	exit: {
		opacity: 0,
		y: 8,
		scale: 0.98,
		transition: TRANSITION
	}
}