const LARGEST_WIDTH = 1600;
const LARGEST_HEIGHT = 1000;
const QUALITY = 0.88;
const LONGEST_LOADING = 15_000;

export const coverOf = async (file: ImageBitmapSource): Promise<string> => {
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

export const coverFrom = async (url: string): Promise<string> => {
	const picture = new Image();
	picture.crossOrigin = "anonymous";
	picture.src = url;
	await Promise.race([
		picture.decode(),
		new Promise((_, reject) => window.setTimeout(() => reject(new Error("too long")), LONGEST_LOADING))
	]);
	return coverOf(picture);
}