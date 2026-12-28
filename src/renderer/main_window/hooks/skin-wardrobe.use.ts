import { skinsApi } from "@/api/skins.api";
import { useAccount } from "@/renderer/main_window/context/account.context";
import { useGameSkins } from "@/renderer/main_window/hooks/game-skins.use";
import { useOwnSkins } from "@/renderer/main_window/hooks/own-skins.use";
import { useSkinAdd } from "@/renderer/main_window/hooks/skin-add.use";
import { useSkinWear } from "@/renderer/main_window/hooks/skin-wear.use";
import { useTextureDelete } from "@/renderer/main_window/hooks/texture-delete.use";
import { ownSkinOf } from "@/renderer/main_window/utils/skins.util";

export const useSkinWardrobe = (playerId: string, isMicrosoft: boolean) => {
	const { skin, skinId, skinModel } = useAccount();
	const game = useGameSkins();
	const own = useOwnSkins(playerId, skinId !== null);
	const { chosen, error, wear } = useSkinWear({ id: skinId, model: skinModel }, ({ ownId }, textureId) => {
		if (ownId && textureId) own.change(ownId, { textureId });
	});
	const adding = useSkinAdd(added => {
		own.put(added);
		wear(ownSkinOf(added, isMicrosoft));
	});
	const deleting = useTextureDelete(skinsApi.remove, own.drop);
	const shown = chosen ?? { id: skinId, model: skinModel, url: skin }

	const retry = () => {
		game.retry();
		own.retry();
	}

	return { game, own, adding, deleting, shown, isMicrosoft, error: error ?? own.error, wear, retry }
}