import { useEffect, useState } from "react";

const loadedImages = new Map<string, string>();

export const useRemoteImage = (path: string | null, load: (path: string) => Promise<string>) => {
	const [, setLoaded] = useState<string | null>(null);
	const [failed, setFailed] = useState<string | null>(null);

	useEffect(() => {
		if (!path || loadedImages.has(path)) return;
		let isActive = true;
		load(path)
			.then(image => {
				loadedImages.set(path, image);
				if (isActive) setLoaded(path);
			})
			.catch(() => {
				if (isActive) setFailed(path);
			});
		return () => {
			isActive = false;
		}
	}, [path, load]);

	return { image: path ? loadedImages.get(path) ?? null : null, isFailed: path !== null && failed === path }
}