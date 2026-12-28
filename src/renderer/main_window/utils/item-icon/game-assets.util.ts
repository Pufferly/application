import { itemIconsApi } from "@/api/item-icons.api";
import { batched } from "@/renderer/main_window/utils/batch.util";

const files = new Map<string, Promise<unknown>>();
const pictures = new Map<string, Promise<HTMLCanvasElement | null>>();

const loadAsset = batched(itemIconsApi.getAssets);

const remember = <T,>(loaded: Map<string, Promise<T>>, name: string, load: () => Promise<T>): Promise<T> => {
	const known = loaded.get(name);
	if (known) return known;
	const content = load();
	loaded.set(name, content);
	content.catch(() => loaded.delete(name));
	return content;
}

const drawPicture = async (source: string) => {
	const image = new Image();
	image.src = source;
	await image.decode();
	const canvas = document.createElement("canvas");
	canvas.width = image.width;
	canvas.height = Math.min(image.width, image.height);
	canvas.getContext("2d", { willReadFrequently: true })?.drawImage(image, 0, 0);
	return canvas;
}

export const assetName = (id: string) => id.replace(/^minecraft:/, "");

export const loadFile = <T,>(name: string) => remember(files, name, async () => {
	const content = await loadAsset(`${name}.json`);
	return content === null ? null : JSON.parse(content) as T;
}) as Promise<T | null>;

export const loadPicture = (name: string) => remember(pictures, name, async () => {
	const source = await loadAsset(`textures/${name}.png`);
	return source === null ? null : drawPicture(source);
});

export const forgetAssets = () => {
	files.clear();
	pictures.clear();
}