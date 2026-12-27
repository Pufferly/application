import { useCallback, useEffect, useState } from "react";
import { IS_MAC } from "@/renderer/main_window/constants/shortcut.constant";

type TitlePanel = "friends" | "settings";

export const useTitlePanels = (isAvailable: boolean) => {
	const [opened, setOpened] = useState<TitlePanel | null>(null);
	if (opened && !isAvailable) setOpened(null);

	const toggle = useCallback((panel: TitlePanel) => setOpened(current => current === panel ? null : panel), []);
	const close = useCallback(() => setOpened(null), []);

	useEffect(() => {
		if (!isAvailable) return;
		const listen = (event: KeyboardEvent) => {
			if (event.code !== "Comma" || event.repeat || !(IS_MAC ? event.metaKey : event.ctrlKey)) return;
			event.preventDefault();
			toggle("settings");
		}
		window.addEventListener("keydown", listen);
		return () => window.removeEventListener("keydown", listen);
	}, [isAvailable, toggle]);

	return { opened, toggle, close }
}