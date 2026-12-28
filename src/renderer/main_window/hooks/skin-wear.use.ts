import type { SkinModel } from "@pufferly/skin-viewer";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { skinsApi } from "@/api/skins.api";
import { WearableSkin } from "@/renderer/main_window/interfaces/skins.interface";
import { skinErrorText } from "@/renderer/main_window/utils/skins.util";

interface Worn {
	id: string | null;
	model: SkinModel | null;
}

export const useSkinWear = (worn: Worn, onWorn: (skin: WearableSkin, textureId: string | null) => void) => {
	const { t, i18n } = useTranslation();
	const [chosen, setChosen] = useState<WearableSkin | null>(null);
	const [error, setError] = useState<string | null>(null);
	const nextRef = useRef<WearableSkin | null>(null);
	const isBusyRef = useRef(false);

	const wear = async (skin: WearableSkin) => {
		const current = chosen ?? worn;
		if (skin.id === current.id && (current.model === null || skin.model === current.model)) return;
		nextRef.current = skin;
		setChosen(skin);
		setError(null);
		if (isBusyRef.current) return;
		isBusyRef.current = true;
		while (nextRef.current) {
			const next: WearableSkin = nextRef.current;
			nextRef.current = null;
			try {
				onWorn(next, await skinsApi.wear(next));
			} catch (reason) {
				if (!nextRef.current) setError(skinErrorText(t, i18n.language, reason));
			}
		}
		isBusyRef.current = false;
		setChosen(null);
	}

	return { chosen, error, wear }
}