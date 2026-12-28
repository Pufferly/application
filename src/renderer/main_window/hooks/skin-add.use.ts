import type { SkinModel } from "@pufferly/skin-viewer";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { skinsApi } from "@/api/skins.api";
import { OwnSkin, SkinFile } from "@/renderer/main_window/interfaces/skins.interface";
import { otherArmsOf, skinErrorText, skinFileUrl } from "@/renderer/main_window/utils/skins.util";
import { useAsyncLoading } from "@/shared/hooks/async-loading.use";

let lastFile = 0;

const read = async (file: File): Promise<{ file: SkinFile; model: SkinModel }> => {
	const key = `file:${++lastFile}`;
	const url = await skinFileUrl(file);
	const { fitsArms, skinArmsFit, skinPreview } = await import("@pufferly/skin-viewer");
	const [preview, fit] = await Promise.all([skinPreview(key, url), skinArmsFit(key, url)]);
	const model = preview?.model ?? "classic";
	return { file: { key, url, fit }, model: fitsArms(fit, model) ? model : otherArmsOf(model) }
}

export const useSkinAdd = (onAdded: (skin: OwnSkin) => void) => {
	const { t, i18n } = useTranslation();
	const [file, setFile] = useState<SkinFile | null>(null);
	const [model, setModel] = useState<SkinModel>("classic");
	const [isBroken, setIsBroken] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const { isLoading: isAdding, load } = useAsyncLoading();
	const lastChoiceRef = useRef(0);

	const choose = async (chosen: File) => {
		const choice = ++lastChoiceRef.current;
		setIsBroken(false);
		setError(null);
		const skin = await read(chosen).catch(() => null);
		if (choice !== lastChoiceRef.current) return;
		setIsBroken(skin === null);
		setFile(skin?.file ?? null);
		if (skin) setModel(skin.model);
	}

	const close = () => {
		if (!isAdding) setFile(null);
	}

	const add = async () => {
		if (!file) return;
		setError(null);
		try {
			const skin = await load(() => skinsApi.add(file.url, model));
			if (!skin) return;
			setFile(null);
			onAdded(skin);
		} catch (reason) {
			setError(skinErrorText(t, i18n.language, reason));
		}
	}

	return { file, model, isBroken, error, isAdding, choose, setModel, close, add }
}