import { useEffect, useState } from "react";
import { secondsLeft } from "@/renderer/main_window/utils/countdown.util";

const CHECK_INTERVAL = 250;

export const useCountdown = (until: number): number => {
	const [left, setLeft] = useState(() => secondsLeft(until));

	useEffect(() => {
		const update = () => {
			const next = secondsLeft(until);
			setLeft(next);
			if (!next) window.clearInterval(timer);
		}
		const timer = window.setInterval(update, CHECK_INTERVAL);
		update();
		return () => window.clearInterval(timer);
	}, [until]);

	return left;
}