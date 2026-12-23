import { SignUpDraft } from "@/renderer/main_window/interfaces/sign-up.interface";

export const TERMS_VERSION = "2026-10-18";
export const MIN_AGE = 13;
export const MIN_BIRTH_YEAR = 1900;
export const NICKNAME_LENGTH = 16;
export const BIRTH_DATE_LENGTH = 10;
export const NICKNAME_CHECK_DELAY = 400;
export const EMPTY_DRAFT: SignUpDraft = { email: "", nickname: "", birthDate: "" }

export const NICKNAME_RULES = {
	length: /^.{3,16}$/s,
	start: /^[A-Za-z_]/,
	chars: /^[A-Za-z0-9_]+$/
} as const;