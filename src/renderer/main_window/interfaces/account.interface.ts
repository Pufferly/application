import type { SkinModel } from "@pufferly/skin-viewer";
import { ApiError } from "@/renderer/main_window/interfaces/api-error.interface";
import { Locale } from "@/shared/interfaces/localization.interface";

export type Role = "user" | "moderator" | "administrator" | "owner";
export type Provider = "microsoft" | "pufferly";
export type RoleIcons = Partial<Record<Role, string>>;

export interface Profile {
	id: string;
	nickname: string | null;
	minecraftName: string | null;
	role: Role | null;
}

export interface TermsChange {
	title: Record<Locale, string>;
	text: Record<Locale, string>;
}

export interface Terms {
	version: string;
	isInForce: boolean;
	changes: TermsChange[];
}

export interface AccountState {
	isKnown: boolean;
	profile: Profile | null;
	skin: string | null;
	skinId: string | null;
	skinModel: SkinModel | null;
	ended: ApiError | null;
	terms: Terms | null;
}

export interface AccountDetails {
	email: string | null;
	createdAt: string;
}

export interface PlayerProps {
	profile: Profile;
	skin: string | null;
}