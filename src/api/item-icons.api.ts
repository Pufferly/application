import { invoke } from "@tauri-apps/api/core";

export const itemIconsApi = {
	getIcon: (item: string) => invoke<string | null>("get_item_icon", { item }),
	saveIcon: (item: string, image: string) => invoke<void>("save_item_icon", { item, image }),
	getAssets: (names: string[]) => invoke<(string | null)[]>("get_game_assets", { names })
}