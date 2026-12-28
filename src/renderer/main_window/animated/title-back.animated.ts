import { Variants } from "framer-motion";

const EASE = [0.23, 1, 0.32, 1] as const;

export const titleBackAnimated: Variants = {
	initial: {
		width: 0,
		opacity: 0
	},
	animate: {
		width: "auto",
		opacity: 1,
		transition: {
			duration: 0.2,
			ease: EASE
		}
	},
	exit: {
		width: 0,
		opacity: 0,
		transition: {
			duration: 0.2,
			ease: EASE
		}
	}
}