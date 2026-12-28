import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { skinsApi } from "@/api/skins.api";
import { SkinVariant } from "@/renderer/main_window/interfaces/skins.interface";
import { skinErrorText } from "@/renderer/main_window/utils/skins.util";

export const useSkinWear = (wornId: string | null) => {
	const { t, i18n } = useTranslation();
	const [chosen, setChosen] = useState<SkinVariant | null>(null);
	const [error, setError] = useState<string | null>(null);
	const nextRef = useRef<SkinVariant | null>(null);
	const isBusyRef = useRef(false);

	const wear = async (skin: SkinVariant) => {
		if (skin.id === (chosen?.id ?? wornId)) return;
		nextRef.current = skin;
		setChosen(skin);
		setError(null);
		if (isBusyRef.current) return;
		isBusyRef.current = true;
		while (nextRef.current) {
			const next: SkinVariant = nextRef.current;
			nextRef.current = null;
			await skinsApi.wear(next).catch((reason: unknown) => {
				if (!nextRef.current) setError(skinErrorText(t, i18n.language, reason));
			});
		}
		isBusyRef.current = false;
		setChosen(null);
	}

	return { chosen, error, wear }
}