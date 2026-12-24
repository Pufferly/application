import { useEffect, useState } from "react";
import { loadedImage, loadImage } from "@/shared/utils/remote-image.util";

export const useRemoteImage = (path: string | null, load: (path: string) => Promise<string>) => {
	const [, setLoaded] = useState<string | null>(null);
	const [failed, setFailed] = useState<string | null>(null);

	useEffect(() => {
		if (!path || loadedImage(path)) return;
		let isActive = true;
		loadImage(path, load)
			.then(() => {
				if (isActive) setLoaded(path);
			})
			.catch(() => {
				if (isActive) setFailed(path);
			});
		return () => {
			isActive = false;
		}
	}, [path, load]);

	return { image: loadedImage(path), isFailed: path !== null && failed === path }
}