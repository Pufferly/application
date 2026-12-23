import { Variants } from "framer-motion";

const TRANSITION = { duration: 0.25, ease: [0.23, 1, 0.32, 1] } as const;

export const fadeAnimated: Variants = {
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