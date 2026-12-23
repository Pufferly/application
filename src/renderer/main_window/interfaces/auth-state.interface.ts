import { ApiError } from "@/renderer/main_window/interfaces/api-error.interface";

export interface SignInState {
	login: string;
	isPasswordChanged: boolean;
}

export interface ForgotPasswordState {
	email: string;
	error: ApiError | null;
}

export interface NewPasswordState {
	email: string;
	resetToken: string;
}

export interface ResetCodeState extends NewPasswordState {
	resendAt: number;
}