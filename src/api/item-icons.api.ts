import { invoke } from "@tauri-apps/api/core";
import { GameItem } from "@/renderer/main_window/interfaces/instance.interface";

export const itemIconsApi = {
	getIcons: (items: string[]) => invoke<(string | null)[]>("get_item_icons", { items }),
	saveIcons: (icons: Record<string, string>) => invoke<void>("save_item_icons", { icons }),
	getItems: () => invoke<GameItem[]>("get_game_items"),
	getAssets: (names: string[]) => invoke<(string | null)[]>("get_game_assets", { names })
}