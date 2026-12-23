import { FormEvent, useState } from "react";
import { accountApi } from "@/api/account.api";
import { ApiError } from "@/renderer/main_window/interfaces/api-error.interface";
import { apiErrorOf } from "@/renderer/main_window/utils/api-error.util";
import { useAsyncLoading } from "@/shared/hooks/async-loading.use";

export const useSignInForm = () => {
	const [login, setLogin] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState<ApiError | null>(null);
	const { isLoading, load } = useAsyncLoading();

	const change = (set: (value: string) => void) => (value: string) => {
		set(value);
		setError(null);
	}

	const submit = async (event: FormEvent) => {
		event.preventDefault();
		if (isLoading) return;
		setError(null);
		try {
			await load(() => accountApi.signIn(login.trim(), password));
		} catch (problem) {
			setError(apiErrorOf(problem));
		}
	}

	return {
		login, password, error, isLoading, submit,
		isFilled: login.trim() !== "" && password !== "",
		changeLogin: change(setLogin),
		changePassword: change(setPassword)
	}
}