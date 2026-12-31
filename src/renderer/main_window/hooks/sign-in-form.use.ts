import { useState } from "react";
import { accountApi } from "@/api/account.api";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { useAuthRequest } from "@/renderer/main_window/hooks/auth-request.use";
import { useRouteNavigate } from "@/renderer/main_window/hooks/route-navigate.use";
import { ApiError } from "@/renderer/main_window/interfaces/api-error.interface";

export const useSignInForm = (initialLogin: string) => {
	const navigate = useRouteNavigate();
	const [login, setLogin] = useState(initialLogin);
	const [password, setPassword] = useState("");
	const { error, setError, isLoading, send } = useAuthRequest();

	const change = (set: (value: string) => void) => (value: string) => {
		set(value);
		setError(null);
	}

	const showError = (problem: ApiError) => {
		if (problem.code === "account-deleting") {
			navigate(ROUTES.restore, { state: problem });
			return;
		}
		setError(problem);
	}

	return {
		login, password, error, isLoading,
		isFilled: login.trim() !== "" && password !== "",
		changeLogin: change(setLogin),
		changePassword: change(setPassword),
		submit: () => void send(() => accountApi.signIn(login.trim(), password), undefined, showError)
	}
}