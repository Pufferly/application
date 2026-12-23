import { useEffect, useState } from "react";
import { ERROR_DELAY } from "@/shared/constants/field-error.constant";

export const useDelayedError = (error: string | null) => {
	const [shown, setShown] = useState<string | null>(null);

	useEffect(() => {
		const timer = window.setTimeout(() => setShown(error), error ? ERROR_DELAY : 0);
		return () => window.clearTimeout(timer);
	}, [error]);

	return error && shown;
}