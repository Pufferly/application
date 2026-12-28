import type { SkinModel } from "@pufferly/skin-viewer";
import { TFunction } from "i18next";
import { OwnSkin, SkinVariant, WearableSkin } from "@/renderer/main_window/interfaces/skins.interface";
import { apiErrorOf, apiErrorText } from "@/renderer/main_window/utils/api-error.util";

const OWN_TEXTS = [
	"maintenance", "microsoft-signed-out", "not-found", "skin-broken", "skin-refused", "skin-worn", "skins-full", "too-many-attempts"
];
const SKIN_WIDTH = 64;
const SKIN_HEIGHTS = [64, 32];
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

export const skinFileUrl = async (file: File): Promise<string> => {
	if (file.type !== "image/png" || file.size > LARGEST_FILE) throw new Error("not a skin");
	const picture = await createImageBitmap(file);
	const isSkin = picture.width === SKIN_WIDTH && SKIN_HEIGHTS.includes(picture.height);
	picture.close();
	if (!isSkin) throw new Error("wrong size");
	return dataUrlOf(file);
}

export const skinErrorText = (t: TFunction, language: string, error: unknown): string => {
	const known = apiErrorOf(error);
	return OWN_TEXTS.includes(known.code) ? t(`skins.errors.${known.code}`) : apiErrorText(t, language, known);
}