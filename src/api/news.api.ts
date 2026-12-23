import { invoke } from "@tauri-apps/api/core";
import { News } from "@/renderer/main_window/interfaces/news.interface";
import { Locale } from "@/shared/interfaces/localization.interface";

export const newsApi = {
	getLatestUpdate: (locale: Locale) => invoke<News | null>("get_latest_update", { locale })
}