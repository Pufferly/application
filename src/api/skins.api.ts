import type { SkinModel } from "@pufferly/skin-viewer";
import { invoke } from "@tauri-apps/api/core";
import { OwnSkin, OwnSkins, SkinSection, WearableSkin } from "@/renderer/main_window/interfaces/skins.interface";

export const skinsApi = {
	getGameSkins: () => invoke<SkinSection[]>("get_game_skins"),
	getOwnSkins: () => invoke<OwnSkins>("get_own_skins"),
	add: (image: string, model: SkinModel) => invoke<OwnSkin>("add_skin", { image, model }),
	changeArms: (id: string, model: SkinModel) => invoke<void>("change_skin_arms", { id, model }),
	remove: (id: string) => invoke<void>("delete_skin", { id }),
	wear: ({ id, model, ownId }: WearableSkin): Promise<string | null> => (
		ownId ? invoke("wear_own_skin", { id: ownId }) : invoke("wear_skin", { id, model })
	)
}