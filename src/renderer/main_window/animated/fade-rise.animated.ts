import { Variants } from "framer-motion";

const EASE = [0.23, 1, 0.32, 1] as const;

export const fadeRiseAnimated: Variants = {
	initial: {
		opacity: 0,
		transform: "translateY(4px)"
	},
	animate: {
		opacity: 1,
		transform: "translateY(0px)",
		transition: {
			duration: 0.25,
			ease: EASE
		}
	},
	exit: {
		opacity: 0,
		transform: "translateY(-4px)",
		transition: {
			duration: 0.25,
			ease: EASE
		}
	}
}