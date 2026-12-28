import { useEffect, useReducer } from "react";
import { useLive } from "@/renderer/main_window/context/live.context";
import { loadedItemIcon, loadItemIcon } from "@/renderer/main_window/utils/item-icon/item-icon.util";

const SCROLLED_PAST = 80;

export const useItemIcon = (item: string): string | null => {
	const { status } = useLive();
	const [, showLoaded] = useReducer((count: number) => count + 1, 0);

	useEffect(() => {
		if (loadedItemIcon(item)) return;
		let isActive = true;
		const timer = window.setTimeout(() => {
			void loadItemIcon(item).then(() => {
				if (isActive) showLoaded();
			});
		}, SCROLLED_PAST);
		return () => {
			isActive = false;
			window.clearTimeout(timer);
		}
	}, [item, status]);

	return loadedItemIcon(item);
}