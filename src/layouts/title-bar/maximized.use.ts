import { useEffect, useState } from "react";
import { windowApi } from "@/api/window.api";

export const useMaximized = (): boolean => {
	const [isMaximized, setIsMaximized] = useState(false);

	useEffect(() => {
		let isActive = true;
		const check = async () => {
			const next = await windowApi.isMaximized();
			if (isActive) setIsMaximized(next);
		}
		void check();
		const listening = windowApi.onResize(() => void check());
		return () => {
			isActive = false;
			void listening.then(stop => stop());
		}
	}, []);

	return isMaximized;
}