import { useState } from "react";
import { passwordResetApi } from "@/api/password-reset.api";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { useAuthRequest } from "@/renderer/main_window/hooks/auth-request.use";
import { useRouteNavigate } from "@/renderer/main_window/hooks/route-navigate.use";
import { ApiError } from "@/renderer/main_window/interfaces/api-error.interface";
import { ForgotPasswordState, NewPasswordState, SignInState } from "@/renderer/main_window/interfaces/auth-state.interface";
import { brokenRuleOf, PasswordRule } from "@/renderer/main_window/utils/new-password.util";

export const useNewPasswordForm = ({ email, resetToken }: NewPasswordState) => {
	const navigate = useRouteNavigate();
	const [password, setPassword] = useState("");
	const [repeated, setRepeated] = useState("");
	const [brokenRule, setBrokenRule] = useState<PasswordRule | null>(null);
	const [isDifferent, setIsDifferent] = useState(false);
	const { error, setError, isLoading, send } = useAuthRequest();

	const change = (set: (value: string) => void) => (value: string) => {
		set(value);
		setBrokenRule(null);
		setIsDifferent(false);
		setError(null);
	}

	const openSignIn = () => {
		const state: SignInState = { login: email, isPasswordChanged: true }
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
		const rule = brokenRuleOf(password);
		setBrokenRule(rule);
		setIsDifferent(!rule && password !== repeated);
		if (rule || password !== repeated) return;
		void send(() => passwordResetApi.complete(resetToken, password), openSignIn, showError);
	}

	return {
		password, repeated, brokenRule, isDifferent, error, isLoading, submit,
		isFilled: password !== "" && repeated !== "",
		changePassword: change(setPassword),
		changeRepeated: change(setRepeated)
	}
}