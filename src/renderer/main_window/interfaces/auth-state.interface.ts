import { ApiError } from "@/renderer/main_window/interfaces/api-error.interface";
import { SignUpDraft } from "@/renderer/main_window/interfaces/sign-up.interface";

export interface SignInState {
	login: string;
	success: "password-changed" | "account-created" | null;
}

export interface ForgotPasswordState {
	email: string;
	error: ApiError | null;
}

export interface NewPasswordState {
	email: string;
	resetToken: string;
}

export interface SignUpState {
	draft: SignUpDraft;
	error: ApiError | null;
}

export interface CodeState {
	email: string;
	token: string;
	resendAt: number;
}

export interface SignUpCodeState extends CodeState {
	draft: SignUpDraft;
}