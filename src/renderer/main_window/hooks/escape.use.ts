import { useEffect } from "react";

export const useEscape = (onEscape?: () => void, isOnTop = false) => {
	useEffect(() => {
		if (!onEscape) return;
		const listen = (event: KeyboardEvent) => {
			if (event.key !== "Escape" || event.defaultPrevented || event.repeat) return;
			if (isOnTop) event.preventDefault();
			onEscape();
		}
		window.addEventListener("keydown", listen, isOnTop);
		return () => window.removeEventListener("keydown", listen, isOnTop);
	}, [onEscape, isOnTop]);
}