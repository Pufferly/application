import type { SkinModel } from "@pufferly/skin-viewer";
import { TFunction } from "i18next";
import { OwnSkin, SkinVariant, WearableSkin } from "@/renderer/main_window/interfaces/skins.interface";
import { apiErrorOf, apiErrorText } from "@/renderer/main_window/utils/api-error.util";

const OWN_TEXTS = [
	"cape-broken", "cape-refused", "cape-worn", "capes-full", "maintenance", "microsoft-signed-out", "not-found", "skin-broken", "skin-refused",
	"skin-worn", "skins-full", "too-many-attempts"
];
const TEXTURE_WIDTH = 64;
const SKIN_HEIGHTS = [64, 32];
const CAPE_HEIGHTS = [32];
const LARGEST_FILE = 1_000_000;

const textureUrlOf = (id: string): string => `https://textures.minecraft.net/texture/${id}`;

export const otherArmsOf = (model: SkinModel): SkinModel => model === "slim" ? "classic" : "slim";

export const gameSkinOf = ({ id, model }: SkinVariant): WearableSkin => ({ id, model, url: textureUrlOf(id), ownId: null });

export const ownSkinOf = ({ id, hash, textureId, model, image }: OwnSkin, isMicrosoft: boolean): WearableSkin => ({
	id: isMicrosoft && textureId ? textureId : hash, model, url: image, ownId: id
});

const dataUrlOf = (file: File): Promise<string> => new Promise((resolve, reject) => {
	const reader = new FileReader();
	reader.onload = () => resolve(reader.result as string);
	reader.onerror = () => reject(reader.error);
	reader.readAsDataURL(file);
});

const textureFileUrl = async (file: File, heights: number[]): Promise<string> => {
	if (file.type !== "image/png" || file.size > LARGEST_FILE) throw new Error("wrong file");
	const picture = await createImageBitmap(file);
	const isFitting = picture.width === TEXTURE_WIDTH && heights.includes(picture.height);
	picture.close();
	if (!isFitting) throw new Error("wrong size");
	return dataUrlOf(file);
}

export const skinFileUrl = (file: File) => textureFileUrl(file, SKIN_HEIGHTS);
export const capeFileUrl = (file: File) => textureFileUrl(file, CAPE_HEIGHTS);

export const skinErrorText = (t: TFunction, language: string, error: unknown): string => {
	const known = apiErrorOf(error);
	return OWN_TEXTS.includes(known.code) ? t(`skins.errors.${known.code}`) : apiErrorText(t, language, known);
}