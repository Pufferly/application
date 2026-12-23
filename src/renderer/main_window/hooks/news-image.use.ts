import { useEffect, useState } from "react";
import { newsApi } from "@/api/news.api";

const loadedImages = new Map<string, string>();

export const useNewsImage = (path: string | null) => {
	const [, setLoaded] = useState<string | null>(null);
	const [failed, setFailed] = useState<string | null>(null);

	useEffect(() => {
		if (!path || loadedImages.has(path)) return;
		let isActive = true;
		newsApi.getImage(path)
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
	}, [path]);

	return { image: path ? loadedImages.get(path) ?? null : null, isFailed: path !== null && failed === path }
}