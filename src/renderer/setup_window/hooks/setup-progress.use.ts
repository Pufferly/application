import { useEffect, useState } from "react";
import { setupApi } from "@/api/setup.api";
import { SetupProgress } from "@/renderer/setup_window/interfaces/setup.interface";

const START: SetupProgress = { step: "files", percent: 0 }

export const useSetupProgress = () => {
	const [progress, setProgress] = useState(START);

	useEffect(() => {
		const listening = setupApi.onProgress(setProgress);
		return () => void listening.then(stop => stop());
	}, []);

	return { progress, restart: () => setProgress(START) }
}