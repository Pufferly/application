import { useCallback, useEffect, useState } from "react";
import { settingsApi } from "@/api/settings.api";
import { useIsGameBusy } from "@/renderer/main_window/context/game.context";
import { apiErrorOf } from "@/renderer/main_window/utils/api-error.util";
import { useAsyncLoading } from "@/shared/hooks/async-loading.use";

export const useCacheClear = () => {
	const { isLoading: isClearing, load } = useAsyncLoading();
	const isBusy = useIsGameBusy();
	const [size, setSize] = useState<number | null>(null);
	const [isAsking, setIsAsking] = useState(false);
	const [problem, setProblem] = useState<string | null>(null);

	const count = useCallback(() => settingsApi.getCacheSize().then(setSize).catch(() => undefined), []);

	useEffect(() => {
		if (!isBusy) void count();
	}, [isBusy, count]);

	const ask = () => {
		setProblem(null);
		setIsAsking(true);
	}

	const close = () => {
		if (!isClearing) setIsAsking(false);
	}

	const clear = () => load(async () => {
		setProblem(null);
		try {
			await settingsApi.clearCache();
			setIsAsking(false);
		} catch (error) {
			setProblem(apiErrorOf(error).code);
		}
		await count();
	});

	return { size, isBusy, isAsking, isClearing, problem, ask, close, clear }
}