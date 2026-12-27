import { useEffect, useReducer } from "react";
import { useLive } from "@/renderer/main_window/context/live.context";
import { loadedItemIcon, loadItemIcon } from "@/renderer/main_window/utils/item-icon/item-icon.util";

export const useItemIcon = (item: string): string | null => {
	const { status } = useLive();
	const [, showLoaded] = useReducer((count: number) => count + 1, 0);

	useEffect(() => {
		if (loadedItemIcon(item)) return;
		let isActive = true;
		void loadItemIcon(item).then(() => {
			if (isActive) showLoaded();
		});
		return () => {
			isActive = false;
		}
	}, [item, status]);

	return loadedItemIcon(item);
}