import { useCallback, useEffect, useState } from "react";
import { IS_MAC } from "@/renderer/main_window/constants/shortcut.constant";

export const useSettingsPanel = (isAvailable: boolean) => {
	const [isOpen, setIsOpen] = useState(false);
	if (isOpen && !isAvailable) setIsOpen(false);

	const toggle = useCallback(() => setIsOpen(current => !current), []);
	const close = useCallback(() => setIsOpen(false), []);

	useEffect(() => {
		if (!isAvailable) return;
		const listen = (event: KeyboardEvent) => {
			if (event.code !== "Comma" || event.repeat || !(IS_MAC ? event.metaKey : event.ctrlKey)) return;
			event.preventDefault();
			toggle();
		}
		window.addEventListener("keydown", listen);
		return () => window.removeEventListener("keydown", listen);
	}, [isAvailable, toggle]);

	return { isOpen, toggle, close }
}