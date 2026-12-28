import type { SkinModel } from "@pufferly/skin-viewer";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { skinsApi } from "@/api/skins.api";
import { useRequest } from "@/renderer/main_window/hooks/request.use";
import { OwnSkin, OwnSkins } from "@/renderer/main_window/interfaces/skins.interface";
import { skinErrorText } from "@/renderer/main_window/utils/skins.util";

const known = new Map<string, OwnSkins>();

export const useOwnSkins = (playerId: string, isWornKnown: boolean) => {
	const { t, i18n } = useTranslation();
	const [own, setOwn] = useState(known.get(playerId) ?? null);
	const [error, setError] = useState<string | null>(null);
	const isChangingRef = useRef(false);

	const save = (skins: OwnSkins) => {
		known.set(playerId, skins);
		setOwn(skins);
	}

	const { isFailed, retry } = useRequest(`own-skins:${playerId}:${isWornKnown}`, async () => {
		save(await skinsApi.getOwnSkins());
		return true;
	});

	const update = (change: (skins: OwnSkin[]) => OwnSkin[]) => {
		const current = known.get(playerId);
		if (current) save({ ...current, skins: change(current.skins) });
	}

	const put = (skin: OwnSkin) => update(skins => [skin, ...skins.filter(({ id }) => id !== skin.id)]);

	const change = (id: string, next: Partial<OwnSkin>) => update(skins => skins.map(skin => skin.id === id ? { ...skin, ...next } : skin));

	const drop = (id: string) => update(skins => skins.filter(skin => skin.id !== id));

	const changeArms = async ({ id, model }: OwnSkin, next: SkinModel): Promise<boolean> => {
		if (isChangingRef.current) return false;
		isChangingRef.current = true;
		setError(null);
		change(id, { model: next });
		try {
			await skinsApi.changeArms(id, next);
			return true;
		} catch (reason) {
			change(id, { model });
			setError(skinErrorText(t, i18n.language, reason));
			return false;
		} finally {
			isChangingRef.current = false;
		}
	}

	return { own, error, isFailed, retry, put, change, drop, changeArms }
}