import { Variants } from "framer-motion";

const TRANSITION = { duration: 0.2, ease: [0.23, 1, 0.32, 1] } as const;

export const menuAnimated: Variants = {
	initial: {
		opacity: 0,
		scale: 0.96
	},
	animate: {
		opacity: 1,
		scale: 1,
		transition: TRANSITION
	},
	exit: {
		opacity: 0,
		scale: 0.96,
		transition: TRANSITION
	}
}