import { useState } from "react";
import { accountApi } from "@/api/account.api";
import { useAuthRequest } from "@/renderer/main_window/hooks/auth-request.use";

export const useSignInForm = (initialLogin: string) => {
	const [login, setLogin] = useState(initialLogin);
	const [password, setPassword] = useState("");
	const { error, setError, isLoading, send } = useAuthRequest();

	const change = (set: (value: string) => void) => (value: string) => {
		set(value);
		setError(null);
	}

	return {
		login, password, error, isLoading,
		isFilled: login.trim() !== "" && password !== "",
		changeLogin: change(setLogin),
		changePassword: change(setPassword),
		submit: () => void send(() => accountApi.signIn(login.trim(), password))
	}
}