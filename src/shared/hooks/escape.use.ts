import { useEffect, useEffectEvent } from "react";

const opened: symbol[] = [];

export const useEscape = (onEscape?: () => void, isOnTop = false) => {
	const isListening = onEscape !== undefined;
	const press = useEffectEvent(() => onEscape?.());

	useEffect(() => {
		if (!isListening) return;
		const own = Symbol("opened");
		if (isOnTop) opened.push(own);

		const listen = (event: KeyboardEvent) => {
			if (event.key !== "Escape" || event.defaultPrevented || event.repeat) return;
			if (isOnTop && opened[opened.length - 1] !== own) return;
			if (isOnTop) event.preventDefault();
			press();
		}

		window.addEventListener("keydown", listen, isOnTop);
		return () => {
			window.removeEventListener("keydown", listen, isOnTop);
			if (isOnTop) opened.splice(opened.indexOf(own), 1);
		}
	}, [isListening, isOnTop]);
}