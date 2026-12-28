import { useCallback, useEffect, useEffectEvent, useState } from "react";
import { useLive } from "@/renderer/main_window/context/live.context";

export const useRequest = <T>(key: string | null, load: () => Promise<T>) => {
	const { status } = useLive();
	const [answers, setAnswers] = useState<Record<string, T | null>>({});
	const answer = key === null ? undefined : answers[key];
	const isLoading = key !== null && answer === undefined;
	const isFailed = answer === null;
	const send = useEffectEvent(load);

	useEffect(() => {
		if (key === null || !isLoading) return;
		let isActive = true;
		send().catch(() => null).then(loaded => {
			if (isActive) setAnswers(known => ({ ...known, [key]: loaded }));
		});
		return () => {
			isActive = false;
		}
	}, [key, isLoading]);

	const retry = useCallback(() => {
		setAnswers(known => Object.fromEntries(Object.entries(known).filter(([, loaded]) => loaded !== null)));
	}, []);

	useEffect(() => {
		if (status === "online") retry();
	}, [status, retry]);

	return { value: answer ?? null, isLoading, isFailed, retry }
}