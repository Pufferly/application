import { useState } from "react";
import { passwordResetApi } from "@/api/password-reset.api";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { useAuthRequest } from "@/renderer/main_window/hooks/auth-request.use";
import { useRouteNavigate } from "@/renderer/main_window/hooks/route-navigate.use";
import { ApiError } from "@/renderer/main_window/interfaces/api-error.interface";
import { ForgotPasswordState, NewPasswordState, SignInState } from "@/renderer/main_window/interfaces/auth-state.interface";
import { passwordErrorOf } from "@/renderer/main_window/utils/field-errors.util";

export const useNewPasswordForm = ({ email, resetToken }: NewPasswordState) => {
	const navigate = useRouteNavigate();
	const [password, setPassword] = useState("");
	const [repeated, setRepeated] = useState("");
	const [passwordError, setPasswordError] = useState<string | null>(null);
	const [isDifferent, setIsDifferent] = useState(false);
	const { error, setError, isLoading, send } = useAuthRequest();

	const change = (set: (value: string) => void) => (value: string) => {
		set(value);
		setPasswordError(null);
		setIsDifferent(false);
		setError(null);
	}

	const openSignIn = () => {
		const state: SignInState = { login: email, success: "password-changed" }
		navigate(ROUTES.signIn, { replace: true, state });
	}

	const showError = (problem: ApiError) => {
		if (problem.code === "reset-expired") {
			const state: ForgotPasswordState = { email, error: problem }
			navigate(ROUTES.forgotPassword, { replace: true, state });
		} else {
			setError(problem);
		}
	}

	const submit = () => {
		const problem = passwordErrorOf(password);
		setPasswordError(problem);
		setIsDifferent(!problem && password !== repeated);
		if (problem || password !== repeated) return;
		void send(() => passwordResetApi.complete(resetToken, password), openSignIn, showError);
	}

	return {
		password, repeated, passwordError, isDifferent, error, isLoading, submit,
		isFilled: password !== "" && repeated !== "",
		changePassword: change(setPassword),
		changeRepeated: change(setRepeated)
	}
}