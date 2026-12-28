import type { SkinArmsFit } from "@pufferly/skin-viewer";
import { useEffect, useState } from "react";

export const useArmsFit = (key: string, url: string): SkinArmsFit | null => {
	const [fit, setFit] = useState<SkinArmsFit | null>(null);

	useEffect(() => {
		let isCurrent = true;
		const load = async () => {
			const { skinArmsFit } = await import("@pufferly/skin-viewer");
			const loaded = await skinArmsFit(key, url);
			if (isCurrent) setFit(loaded);
		}

		void load();
		return () => {
			isCurrent = false;
		}
	}, [key, url]);

	return fit;
}