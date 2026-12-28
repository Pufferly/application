import type { SkinPreview } from "@pufferly/skin-viewer";
import { useEffect, useState } from "react";
import { SkinVariant } from "@/renderer/main_window/interfaces/skins.interface";
import { textureUrlOf } from "@/renderer/main_window/utils/skins.util";

const known = new Map<string, SkinPreview>();

const load = async ({ id, model }: SkinVariant): Promise<SkinPreview | null> => {
	const { skinPreview } = await import("@pufferly/skin-viewer");
	const preview = await skinPreview(id, textureUrlOf(id), model);
	if (preview) known.set(id, preview);
	return preview;
}

export const useSkinPreview = (skin: SkinVariant): SkinPreview | undefined => {
	const [, setLoadedId] = useState<string | null>(null);
	const preview = known.get(skin.id);

	useEffect(() => {
		if (preview) return;
		let isCurrent = true;
		void load(skin).then(() => {
			if (isCurrent) setLoadedId(skin.id);
		});
		return () => {
			isCurrent = false;
		}
	}, [skin, preview]);

	return preview;
}