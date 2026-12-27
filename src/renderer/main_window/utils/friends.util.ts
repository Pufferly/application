import { TFunction } from "i18next";
import { apiErrorOf, apiErrorText } from "@/renderer/main_window/utils/api-error.util";

const OWN_TEXTS = ["maintenance", "switched-off", "not-found", "user-not-found"];

export const friendsErrorText = (t: TFunction, language: string, error: unknown): string => {
	const known = apiErrorOf(error);
	return OWN_TEXTS.includes(known.code) ? t(`friends.errors.${known.code}`) : apiErrorText(t, language, known);
}