import { Variants } from "framer-motion";

const ENTER = { duration: 0.3, ease: [0.25, 0.8, 0.25, 1] } as const;
const EXIT = { duration: 0.2, ease: [0.4, 0, 1, 1] } as const;

export const slideInPanelAnimated: Variants = {
	initial: {
		x: "100%"
	},
	animate: {
		x: 0,
		transition: ENTER
	},
	exit: {
		x: "100%",
		transition: EXIT
	}
}

export const slideInBackdropAnimated: Variants = {
	initial: {
		opacity: 0
	},
	animate: {
		opacity: 1,
		transition: ENTER
	},
	exit: {
		opacity: 0,
		transition: EXIT
	}
}