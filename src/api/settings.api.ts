import { invoke } from "@tauri-apps/api/core";
import { Settings, SettingsInfo } from "@/renderer/main_window/interfaces/settings.interface";

export const settingsApi = {
	get: () => invoke<SettingsInfo>("get_settings"),
	save: (settings: Settings) => invoke<void>("save_settings", { settings }),
	getCacheSize: () => invoke<number>("get_cache_size"),
	clearCache: () => invoke<void>("clear_cache"),
	findUpdate: () => invoke<string | null>("find_update"),
	restartToUpdate: () => invoke<void>("restart_to_update")
}