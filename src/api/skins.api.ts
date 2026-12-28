import { invoke } from "@tauri-apps/api/core";
import { SkinSection, SkinVariant } from "@/renderer/main_window/interfaces/skins.interface";

export const skinsApi = {
	getGameSkins: () => invoke<SkinSection[]>("get_game_skins"),
	wear: ({ id, model }: SkinVariant) => invoke<void>("wear_skin", { id, model })
}