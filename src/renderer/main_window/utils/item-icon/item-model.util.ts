import { LONGEST_PARENT_CHAIN } from "@/renderer/main_window/constants/item-icon.constant";
import { ItemModel, ItemNode, ModelFile, Point, TextureValue, Tint } from "@/renderer/main_window/interfaces/item-model.interface";
import { assetName, loadFile, loadPicture } from "@/renderer/main_window/utils/item-icon/game-assets.util";

const limited = (value: number) => Math.min(1, Math.max(0, value));

const grassColor = async ({ temperature = 0.5, downfall = 1 }: Tint): Promise<Point | null> => {
	const map = await loadPicture("colormap/grass");
	const pixels = map?.getContext("2d");
	if (!map || !pixels) return null;
	const warmth = limited(temperature);
	const x = Math.round((1 - warmth) * (map.width - 1));
	const y = Math.round((1 - limited(downfall) * warmth) * (map.height - 1));
	const [red, green, blue] = pixels.getImageData(x, y, 1, 1).data;
	return [red / 255, green / 255, blue / 255];
}

export const tintColor = async (tint: Tint | undefined): Promise<Point | null> => {
	if (!tint) return null;
	if (tint.type === "minecraft:grass") return grassColor(tint);
	const value = tint.type === "minecraft:constant" ? tint.value : tint.default;
	return typeof value === "number" ? [(value >> 16 & 255) / 255, (value >> 8 & 255) / 255, (value & 255) / 255] : null;
}

const chosenNode = ({ property, cases, entries, fallback }: ItemNode): ItemNode | undefined => {
	const inventory = property === "minecraft:display_context" && cases?.find(({ when }) => [when].flat().includes("gui"));
	return inventory ? inventory.model : fallback ?? (cases ?? entries)?.[0]?.model;
}

export const modelNodesOf = (node: ItemNode | undefined): ItemNode[] => {
	switch (node?.type) {
		case "minecraft:model": return [node];
		case "minecraft:composite": return node.models?.flatMap(modelNodesOf) ?? [];
		case "minecraft:select":
		case "minecraft:range_dispatch": return modelNodesOf(chosenNode(node));
		case "minecraft:condition": return modelNodesOf(node.on_false);
		default: return [];
	}
}

export const loadModel = async (id: string): Promise<ItemModel | null> => {
	const chain: ModelFile[] = [];
	let current: string | undefined = assetName(id);
	while (current && !current.startsWith("builtin/") && chain.length < LONGEST_PARENT_CHAIN) {
		const file: ModelFile | null = await loadFile<ModelFile>(`models/${current}`);
		if (!file) return null;
		chain.push(file);
		current = file.parent && assetName(file.parent);
	}
	return {
		textures: Object.assign({}, ...chain.map(({ textures }) => textures).reverse()),
		elements: chain.find(({ elements }) => elements)?.elements ?? [],
		display: chain.find(({ display }) => display?.gui)?.display?.gui ?? {},
		isFlat: current === "builtin/generated"
	}
}

const spriteOf = (value: TextureValue | undefined) => typeof value === "string" ? value : value?.sprite;

export const textureOf = (textures: ItemModel["textures"], reference: string): string | null => {
	const seen = new Set<string>();
	let name = spriteOf(textures[reference.replace("#", "")]);
	while (name?.startsWith("#") && !seen.has(name)) {
		seen.add(name);
		name = spriteOf(textures[name.slice(1)]);
	}
	return name && !name.startsWith("#") ? assetName(name) : null;
}