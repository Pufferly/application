import { useEffect, useRef, useState } from "react";

const TURN_BACK_TIME = 500;

export const useCardFlip = () => {
	const [isFlipping, setIsFlipping] = useState(false);
	const timerRef = useRef<number | undefined>(undefined);

	useEffect(() => () => window.clearTimeout(timerRef.current), []);

	const onMouseEnter = () => {
		window.clearTimeout(timerRef.current);
		setIsFlipping(true);
	}

	const onMouseLeave = () => {
		window.clearTimeout(timerRef.current);
		timerRef.current = window.setTimeout(() => setIsFlipping(false), TURN_BACK_TIME);
	}

	return { isFlipping, onMouseEnter, onMouseLeave }
}