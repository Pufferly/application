import { ApiError } from "@/renderer/main_window/interfaces/api-error.interface";

export interface Profile {
	id: string;
	nickname: string | null;
	minecraftName: string | null;
}

export interface AccountState {
	isKnown: boolean;
	profile: Profile | null;
	skin: string | null;
	ended: ApiError | null;
}

export interface PlayerProps {
	profile: Profile;
	skin: string | null;
}