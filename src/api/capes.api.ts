import { invoke } from "@tauri-apps/api/core";
import { Cape, Capes } from "@/renderer/main_window/interfaces/capes.interface";

export const capesApi = {
	getCapes: () => invoke<Capes>("get_capes"),
	wear: (id: string | null) => invoke<void>("wear_cape", { id }),
	add: (image: string) => invoke<Cape>("add_cape", { image }),
	remove: (id: string) => invoke<void>("delete_cape", { id })
}