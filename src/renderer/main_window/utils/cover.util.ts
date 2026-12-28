const LARGEST_WIDTH = 1600;
const LARGEST_HEIGHT = 1000;
const QUALITY = 0.88;

export const coverOf = async (file: Blob): Promise<string> => {
	const picture = await createImageBitmap(file);
	const scale = Math.min(1, Math.max(LARGEST_WIDTH / picture.width, LARGEST_HEIGHT / picture.height));
	const width = Math.min(LARGEST_WIDTH, Math.round(picture.width * scale));
	const height = Math.min(LARGEST_HEIGHT, Math.round(picture.height * scale));
	const canvas = document.createElement("canvas");
	canvas.width = width;
	canvas.height = height;
	const context = canvas.getContext("2d");
	if (!context) throw new Error("no canvas");
	context.imageSmoothingQuality = "high";
	context.drawImage(picture, (width - picture.width * scale) / 2, (height - picture.height * scale) / 2, picture.width * scale, picture.height * scale);
	picture.close();
	return canvas.toDataURL("image/jpeg", QUALITY);
}