import { itemIconsApi } from "@/api/item-icons.api";
import { batched } from "@/renderer/main_window/utils/batch.util";

const SAVE_DELAY = 500;
const WORKERS = [0, 1, 2, 3];

const icons = new Map<string, string>();
const pending = new Map<string, Promise<void>>();
const unsaved = new Map<string, string>();
const known = new Set<string>();

const loadSaved = batched(itemIconsApi.getIcons);

const findSaved = async (item: string) => {
	const saved = await loadSaved(item);
	known.add(item);
	if (saved) icons.set(item, saved);
}

const save = (item: string, icon: string) => {
	if (unsaved.size === 0) {
		window.setTimeout(() => {
			void itemIconsApi.saveIcons(Object.fromEntries(unsaved));
			unsaved.clear();
		}, SAVE_DELAY);
	}
	unsaved.set(item, icon);
}

const findIcon = async (item: string) => {
	if (!known.has(item)) await findSaved(item);
	if (icons.has(item)) return;
	const { drawItemIcon } = await import("@/renderer/main_window/utils/item-icon/item-drawing.util");
	const icon = await drawItemIcon(item);
	if (!icon) return;
	icons.set(item, icon);
	save(item, icon);
}

const request = (item: string): Promise<void> => {
	const current = pending.get(item);
	if (current) return current;
	const next = findIcon(item).finally(() => pending.delete(item));
	pending.set(item, next);
	return next;
}

export const loadedItemIcon = (item: string): string | null => icons.get(item) ?? null;

export const loadItemIcon = (item: string): Promise<void> => request(item).catch(() => {});

let preparing: Promise<unknown> | null = null;

const prepare = async (items: string[]) => {
	await Promise.all(items.filter(item => !known.has(item)).map(findSaved));
	const missing = items.filter(item => !icons.has(item));

	await Promise.all(WORKERS.map(async () => {
		for (let item = missing.shift(); item; item = missing.shift()) await request(item);
	}));
}

export const prepareItemIcons = (items: string[]) => {
	preparing ??= prepare(items).catch(() => {}).finally(() => {
		preparing = null;
	});
}