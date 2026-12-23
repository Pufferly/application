import { useState } from "react";
import { passwordResetApi } from "@/api/password-reset.api";
import { EMAIL_PATTERN, RESEND_DELAY } from "@/renderer/main_window/constants/auth.constant";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { useAuthRequest } from "@/renderer/main_window/hooks/auth-request.use";
import { useRouteNavigate } from "@/renderer/main_window/hooks/route-navigate.use";
import { ApiError } from "@/renderer/main_window/interfaces/api-error.interface";
import { ForgotPasswordState, ResetCodeState } from "@/renderer/main_window/interfaces/auth-state.interface";
import { secondsAfter } from "@/renderer/main_window/utils/countdown.util";

export const useForgotPasswordForm = (initial: ForgotPasswordState | null) => {
	const navigate = useRouteNavigate();
	const [email, setEmail] = useState(initial?.email ?? "");
	const [isEmailWrong, setIsEmailWrong] = useState(false);
	const { error, setError, isLoading, send } = useAuthRequest(initial?.error);

	const start = async () => {
		const address = email.trim();
		const { resetToken } = await passwordResetApi.start(address);
		const state: ResetCodeState = { email: address, resetToken, resendAt: secondsAfter(RESEND_DELAY) }
		navigate(ROUTES.resetCode, { state });
	}

	const showError = (problem: ApiError) => {
		if (problem.code === "invalid-input") {
			setIsEmailWrong(true);
		} else {
			setError(problem);
		}
	}

	return {
		email, isEmailWrong, error, isLoading,
		changeEmail: (value: string) => {
			setEmail(value);
			setIsEmailWrong(false);
			setError(null);
		},
		submit: () => {
			if (EMAIL_PATTERN.test(email.trim())) {
				void send(start, undefined, showError);
			} else {
				setIsEmailWrong(true);
			}
		}
	}
}