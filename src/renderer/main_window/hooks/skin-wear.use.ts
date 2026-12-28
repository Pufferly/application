import type { SkinModel } from "@pufferly/skin-viewer";
import { skinsApi } from "@/api/skins.api";
import { useLastChoice } from "@/renderer/main_window/hooks/last-choice.use";
import { WearableSkin } from "@/renderer/main_window/interfaces/skins.interface";

interface Worn {
	id: string | null;
	model: SkinModel | null;
}

export const useSkinWear = (worn: Worn, onWorn: (skin: WearableSkin, textureId: string | null) => void) => {
	const { chosen, error, choose } = useLastChoice<WearableSkin>(async skin => onWorn(skin, await skinsApi.wear(skin)));

	const wear = (skin: WearableSkin) => {
		const current = chosen?.item ?? worn;
		if (skin.id === current.id && (current.model === null || skin.model === current.model)) return;
		void choose(skin);
	}

	return { chosen: chosen?.item ?? null, error, wear }
}