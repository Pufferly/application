import { Variants } from "framer-motion";

const EASE = [0.23, 1, 0.32, 1] as const;

export const noticeAnimated: Variants = {
	initial: {
		height: 0,
		opacity: 0
	},
	animate: {
		height: "auto",
		opacity: 1,
		transition: {
			duration: 0.25,
			ease: EASE
		}
	},
	exit: {
		height: 0,
		opacity: 0,
		transition: {
			duration: 0.2,
			ease: EASE
		}
	}
}