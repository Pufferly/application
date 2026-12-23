import { ApiError } from "@/renderer/main_window/interfaces/api-error.interface";

export interface NewPlayer {
	name: string;
	email: string | null;
	skinUrl: string | null;
}

export interface MicrosoftState {
	error: ApiError;
}

export type MicrosoftStage = "loading" | "code" | "signing" | "failed";