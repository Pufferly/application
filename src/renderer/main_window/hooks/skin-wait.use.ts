import { useEffect, useState } from "react";

const LONGEST_WAIT = 5000;

export const useSkinWait = (skin: string | null): boolean => {
	const [isOver, setIsOver] = useState(false);

	useEffect(() => {
		const timer = window.setTimeout(() => setIsOver(true), LONGEST_WAIT);
		return () => window.clearTimeout(timer);
	}, []);

	return !skin && !isOver;
}