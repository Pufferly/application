import { ICON_SIZE } from "@/renderer/main_window/constants/item-icon.constant";
import { ItemNode, ItemPart } from "@/renderer/main_window/interfaces/item-model.interface";
import { closeRenderer, drawBlockItem, transformationMatrix } from "@/renderer/main_window/utils/item-icon/block-item.util";
import { drawFlatItem } from "@/renderer/main_window/utils/item-icon/flat-item.util";
import { forgetAssets, loadFile } from "@/renderer/main_window/utils/item-icon/game-assets.util";
import { loadModel, modelNodesOf } from "@/renderer/main_window/utils/item-icon/item-model.util";

const IDLE_TIME = 10_000;

let drawing = 0;
let idleTimer: number | undefined;

const release = () => {
	closeRenderer();
	forgetAssets();
}

const loadPart = async ({ model: id = "", tints = [], transformation }: ItemNode): Promise<ItemPart | null> => {
	const model = await loadModel(id);
	return model && { model, tints, matrix: transformationMatrix(transformation) }
}

const draw = async (item: string) => {
	const definition = await loadFile<{ model: ItemNode }>(`items/${item}`);
	const loaded = await Promise.all(modelNodesOf(definition?.model).map(loadPart));
	const parts = loaded.filter(part => part !== null);
	const flat = parts.filter(({ model }) => model.isFlat);
	const blocks = parts.filter(({ model }) => !model.isFlat && model.elements.length > 0);
	const canvas = document.createElement("canvas");
	canvas.width = ICON_SIZE;
	canvas.height = ICON_SIZE;
	const context = canvas.getContext("2d");
	if (!context || flat.length + blocks.length === 0) return null;
	for (const part of flat) await drawFlatItem(context, part);
	if (blocks.length > 0) await drawBlockItem(context, blocks);
	return canvas.toDataURL("image/png");
}

export const drawItemIcon = async (item: string): Promise<string | null> => {
	drawing++;
	window.clearTimeout(idleTimer);
	try {
		return await draw(item);
	} finally {
		drawing--;
		if (drawing === 0) idleTimer = window.setTimeout(release, IDLE_TIME);
	}
}