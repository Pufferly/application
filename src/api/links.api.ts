import { invoke } from "@tauri-apps/api/core";
import { Links } from "@/renderer/main_window/interfaces/links.interface";

export const linksApi = {
	get: () => invoke<Links>("get_links")
}