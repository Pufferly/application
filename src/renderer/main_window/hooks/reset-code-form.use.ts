import { useState } from "react";
import { passwordResetApi } from "@/api/password-reset.api";
import { RESEND_DELAY } from "@/renderer/main_window/constants/auth.constant";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { useAuthRequest } from "@/renderer/main_window/hooks/auth-request.use";
import { useRouteNavigate } from "@/renderer/main_window/hooks/route-navigate.use";
import { ApiError } from "@/renderer/main_window/interfaces/api-error.interface";
import { ForgotPasswordState, NewPasswordState, ResetCodeState } from "@/renderer/main_window/interfaces/auth-state.interface";
import { apiErrorOf } from "@/renderer/main_window/utils/api-error.util";
import { secondsAfter } from "@/renderer/main_window/utils/countdown.util";
import { CODE_LENGTH } from "@/shared/constants/verification-code.constant";

export const useResetCodeForm = (initial: ResetCodeState) => {
	const { email, resetToken } = initial;
	const navigate = useRouteNavigate();
	const [code, setCode] = useState("");
	const [resendAt, setResendAt] = useState(initial.resendAt);
	const [isResent, setIsResent] = useState(false);
	const { error, setError, isLoading, send } = useAuthRequest();

	const waitUntil = (next: number) => {
		const state: ResetCodeState = { ...initial, resendAt: next }
		setResendAt(next);
		navigate(ROUTES.resetCode, { replace: true, state });
	}

	const showError = (problem: ApiError) => {
		setCode("");
		if (problem.code === "reset-expired") {
			const state: ForgotPasswordState = { email, error: problem }
			navigate(ROUTES.forgotPassword, { replace: true, state });
		} else {
			setError(problem);
		}
	}

	const verify = (value: string) => {
		const state: NewPasswordState = { email, resetToken }
		setIsResent(false);
		void send(
			() => passwordResetApi.verify(resetToken, value),
			() => navigate(ROUTES.newPassword, { replace: true, state }),
			showError
		);
	}

	const resend = async () => {
		setError(null);
		setIsResent(false);
		try {
			await passwordResetApi.resend(resetToken);
			setCode("");
			setIsResent(true);
			waitUntil(secondsAfter(RESEND_DELAY));
		} catch (problem) {
			const failure = apiErrorOf(problem);
			showError(failure);
			if (failure.retryAfter) waitUntil(secondsAfter(failure.retryAfter));
		}
	}

	return {
		code, error, isLoading, isResent, resendAt, resend,
		isFilled: code.length === CODE_LENGTH,
		changeCode: (value: string) => {
			setCode(value);
			setError(null);
			if (value.length === CODE_LENGTH) verify(value);
		},
		submit: () => verify(code)
	}
}