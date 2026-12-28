import type { SkinPreview } from "@pufferly/skin-viewer";
import { useEffect, useState } from "react";
import { WearableSkin } from "@/renderer/main_window/interfaces/skins.interface";

const known = new Map<string, SkinPreview>();

export const useSkinPreview = ({ id, model, url }: Pick<WearableSkin, "id" | "model" | "url">): SkinPreview | undefined => {
	const [, setLoadedKey] = useState<string | null>(null);
	const key = `${id}:${model}`;
	const preview = known.get(key);

	useEffect(() => {
		if (preview) return;
		let isCurrent = true;
		const load = async () => {
			const { skinPreview } = await import("@pufferly/skin-viewer");
			const loaded = await skinPreview(id, url, model);
			if (loaded) known.set(key, loaded);
			if (isCurrent) setLoadedKey(key);
		}

		void load();
		return () => {
			isCurrent = false;
		}
	}, [id, model, url, key, preview]);

	return preview;
}