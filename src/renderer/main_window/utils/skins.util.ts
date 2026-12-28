import { TFunction } from "i18next";
import { apiErrorOf, apiErrorText } from "@/renderer/main_window/utils/api-error.util";

const OWN_TEXTS = ["maintenance", "microsoft-signed-out", "skin-refused", "too-many-attempts"];

export const textureUrlOf = (id: string): string => `https://textures.minecraft.net/texture/${id}`;

export const skinErrorText = (t: TFunction, language: string, error: unknown): string => {
	const known = apiErrorOf(error);
	return OWN_TEXTS.includes(known.code) ? t(`skins.errors.${known.code}`) : apiErrorText(t, language, known);
}