import { useEffect, useState } from "react";
import { settingsApi } from "@/api/settings.api";
import { UPDATE_CHECK_EVERY, UPDATE_CHECK_PAUSE } from "@/renderer/main_window/constants/update.constant";

export const useUpdateCheck = (): string | null => {
	const [version, setVersion] = useState<string | null>(null);

	useEffect(() => {
		let isActive = true;
		let checkedAt = 0;

		const check = async () => {
			checkedAt = Date.now();
			const found = await settingsApi.findUpdate();
			if (isActive) setVersion(found);
		}

		const checkAgain = () => {
			if (Date.now() - checkedAt >= UPDATE_CHECK_PAUSE) check().catch(() => undefined);
		}

		checkAgain();
		const timer = window.setInterval(checkAgain, UPDATE_CHECK_EVERY);
		window.addEventListener("focus", checkAgain);
		return () => {
			isActive = false;
			window.clearInterval(timer);
			window.removeEventListener("focus", checkAgain);
		}
	}, []);

	return version;
}