import { itemIconsApi } from "@/api/item-icons.api";

interface AssetRequest {
	name: string;
	resolve: (content: string | null) => void;
	reject: (error: unknown) => void;
}

let requests: AssetRequest[] = [];
const files = new Map<string, Promise<unknown>>();
const pictures = new Map<string, Promise<HTMLCanvasElement | null>>();

const sendRequests = () => {
	const sent = requests;
	requests = [];
	itemIconsApi.getAssets(sent.map(({ name }) => name))
		.then(contents => sent.forEach(({ resolve }, index) => resolve(contents[index] ?? null)))
		.catch(error => sent.forEach(({ reject }) => reject(error)));
}

const loadAsset = (name: string) => new Promise<string | null>((resolve, reject) => {
	if (requests.length === 0) setTimeout(sendRequests);
	requests.push({ name, resolve, reject });
});

const remember = <T,>(loaded: Map<string, Promise<T>>, name: string, load: () => Promise<T>): Promise<T> => {
	const known = loaded.get(name);
	if (known) return known;
	const content = load();
	loaded.set(name, content);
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