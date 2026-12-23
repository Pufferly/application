import { useCallback, useRef, useState } from "react";

const SHORTEST_LOADING = 600;

const delay = (time: number) => new Promise<void>(resolve => {
	window.setTimeout(resolve, time);
});

export const useAsyncLoading = () => {
	const isLoadingRef = useRef(false);
	const [isLoading, setIsLoading] = useState(false);

	const load = useCallback(async (action: () => Promise<void>) => {
		if (isLoadingRef.current) return;
		isLoadingRef.current = true;
		setIsLoading(true);
		const shortest = delay(SHORTEST_LOADING);
		try {
			await action();
		} finally {
			await shortest;
			isLoadingRef.current = false;
			setIsLoading(false);
		}
	}, []);

	return { isLoading, load }
}