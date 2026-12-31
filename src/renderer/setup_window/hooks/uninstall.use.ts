import { useEffect, useState } from "react";
import { setupApi } from "@/api/setup.api";
import { useSetupProgress } from "@/renderer/setup_window/hooks/setup-progress.use";
import { SetupFailure, UninstallScreen } from "@/renderer/setup_window/interfaces/setup.interface";
import { failureOf } from "@/renderer/setup_window/utils/setup.util";
import { useAsyncLoading } from "@/shared/hooks/async-loading.use";

export const useUninstall = () => {
	const [screen, setScreen] = useState<UninstallScreen>("question");
	const [isWiping, setIsWiping] = useState(false);
	const [dataSize, setDataSize] = useState<number | null>(null);
	const [failure, setFailure] = useState<SetupFailure | null>(null);
	const { progress, restart } = useSetupProgress();
	const { isLoading: isAsking, load } = useAsyncLoading();

	useEffect(() => {
		void setupApi.getDataSize().then(setDataSize);
	}, []);

	const uninstall = async () => {
		restart();
		setScreen("progress");
		try {
			await setupApi.uninstall(isWiping);
			setScreen("done");
		} catch (problem) {
			setFailure(failureOf(problem));
			setScreen("failed");
		}
	}

	return {
		screen, isWiping, dataSize, failure, progress, isAsking, setIsWiping, uninstall,
		open: setScreen,
		ask: () => void load(async () => {
			if (await setupApi.isLauncherOpen()) {
				setScreen("open");
			} else {
				void uninstall();
			}
		})
	}
}