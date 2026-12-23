import { useEffect } from "react";

export const useEscape = (onEscape?: () => void) => {
	useEffect(() => {
		if (!onEscape) return;
		const listen = (event: KeyboardEvent) => {
			if (event.key === "Escape" && !event.defaultPrevented && !event.repeat) onEscape();
		}
		window.addEventListener("keydown", listen);
		return () => window.removeEventListener("keydown", listen);
	}, [onEscape]);
}