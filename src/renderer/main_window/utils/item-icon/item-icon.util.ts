import { itemIconsApi } from "@/api/item-icons.api";

const icons = new Map<string, string>();
const pending = new Map<string, Promise<void>>();

const findIcon = async (item: string) => {
	const saved = await itemIconsApi.getIcon(item);
	if (saved) return saved;
	const { drawItemIcon } = await import("@/renderer/main_window/utils/item-icon/item-drawing.util");
	const drawn = await drawItemIcon(item);
	if (drawn) void itemIconsApi.saveIcon(item, drawn);
	return drawn;
}

export const loadedItemIcon = (item: string): string | null => icons.get(item) ?? null;

export const loadItemIcon = (item: string): Promise<void> => {
	const current = pending.get(item) ?? findIcon(item)
		.then(icon => {
			if (icon) icons.set(item, icon);
		})
		.catch(() => {})
		.finally(() => pending.delete(item));
	pending.set(item, current);
	return current;
}