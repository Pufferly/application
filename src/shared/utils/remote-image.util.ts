const loadedImages = new Map<string, string>();

export const loadedImage = (path: string | null): string | null => path ? loadedImages.get(path) ?? null : null;

export const loadImage = async (path: string, load: (path: string) => Promise<string>) => {
	if (!loadedImages.has(path)) loadedImages.set(path, await load(path));
}