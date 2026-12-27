import { ICON_SIZE, LARGEST_LAYER } from "@/renderer/main_window/constants/item-icon.constant";
import { ItemPart, Point } from "@/renderer/main_window/interfaces/item-model.interface";
import { loadPicture } from "@/renderer/main_window/utils/item-icon/game-assets.util";
import { textureOf, tintColor } from "@/renderer/main_window/utils/item-icon/item-model.util";

const tinted = (picture: HTMLCanvasElement, tint: Point) => {
	const canvas = document.createElement("canvas");
	canvas.width = picture.width;
	canvas.height = picture.height;
	const context = canvas.getContext("2d");
	if (!context) return picture;
	context.drawImage(picture, 0, 0);
	context.globalCompositeOperation = "multiply";
	context.fillStyle = `rgb(${tint.map(channel => Math.round(channel * 255)).join(" ")})`;
	context.fillRect(0, 0, canvas.width, canvas.height);
	context.globalCompositeOperation = "destination-in";
	context.drawImage(picture, 0, 0);
	return canvas;
}

export const drawFlatItem = async (context: CanvasRenderingContext2D, { model, tints }: ItemPart) => {
	context.imageSmoothingEnabled = false;
	for (let layer = 0; layer < LARGEST_LAYER; layer++) {
		const texture = textureOf(model.textures, `layer${layer}`);
		const picture = texture && await loadPicture(texture);
		if (!picture) continue;
		const tint = await tintColor(tints[layer]);
		context.drawImage(tint ? tinted(picture, tint) : picture, 0, 0, ICON_SIZE, ICON_SIZE);
	}
}