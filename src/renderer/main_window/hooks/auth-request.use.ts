import { useState } from "react";
import { ApiError } from "@/renderer/main_window/interfaces/api-error.interface";
import { apiErrorOf } from "@/renderer/main_window/utils/api-error.util";
import { useAsyncLoading } from "@/shared/hooks/async-loading.use";

export const useAuthRequest = (initialError: ApiError | null = null) => {
	const [error, setError] = useState(initialError);
	const { isLoading, load } = useAsyncLoading();

	const send = async (request: () => Promise<void>, onSuccess?: () => void, onError: (error: ApiError) => void = setError) => {
		if (isLoading) return;
		setError(null);
		try {
			await load(request);
		} catch (problem) {
			onError(apiErrorOf(problem));
			return;
		}
		onSuccess?.();
	}

	return { error, setError, isLoading, send }
}