import { skinsApi } from "@/api/skins.api";
import { useRequest } from "@/renderer/main_window/hooks/request.use";
import { SkinSection } from "@/renderer/main_window/interfaces/skins.interface";

let known: SkinSection[] | null = null;

const load = async (): Promise<SkinSection[]> => {
	known = await skinsApi.getGameSkins();
	return known;
}

export const useGameSkins = () => {
	const { value, isFailed, retry } = useRequest(known ? null : "game-skins", load);

	return { sections: known ?? value, isFailed, retry }
}