import { invoke } from "@tauri-apps/api/core";
import { Locale } from "@/shared/interfaces/localization.interface";

export const languageApi = {
	get: () => invoke<Locale>("get_language"),
	set: (language: Locale) => invoke<void>("set_language", { language })
}