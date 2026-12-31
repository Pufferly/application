import { useEffect, useState } from "react";
import { setupApi } from "@/api/setup.api";
import { USUAL_PLACES } from "@/renderer/setup_window/constants/setup.constant";
import { useSetupProgress } from "@/renderer/setup_window/hooks/setup-progress.use";
import { FolderState, InstallScreen, Places, Setup, SetupFailure } from "@/renderer/setup_window/interfaces/setup.interface";
import { failureOf } from "@/renderer/setup_window/utils/setup.util";

export const useInstall = ({ folder: firstFolder, size, found }: Setup) => {
	const [screen, setScreen] = useState<InstallScreen>(found ? "found" : "welcome");
	const [folder, setFolder] = useState(firstFolder);
	const [folderState, setFolderState] = useState<FolderState | null>(null);
	const [places, setPlaces] = useState(USUAL_PLACES);
	const [isUpdate, setIsUpdate] = useState(false);
	const [failure, setFailure] = useState<SetupFailure | null>(null);
	const { progress, restart } = useSetupProgress();

	useEffect(() => {
		let isActive = true;
		setFolderState(null);
		void setupApi.checkFolder(folder, size).then(state => {
			if (isActive) setFolderState(state);
		});
		return () => {
			isActive = false;
		}
	}, [folder, size]);

	const install = async (isUpdating: boolean) => {
		restart();
		setIsUpdate(isUpdating);
		setScreen("progress");
		try {
			await setupApi.install(isUpdating ? firstFolder : folder, isUpdating ? null : places);
			setScreen("done");
		} catch (problem) {
			setFailure(failureOf(problem));
			setScreen("failed");
		}
	}

	return {
		screen, folder, folderState, places, failure, progress, install,
		open: setScreen,
		retry: () => void install(isUpdate),
		changePlace: (place: keyof Places) => (isOn: boolean) => setPlaces(current => ({ ...current, [place]: isOn })),
		chooseFolder: async () => {
			const chosen = await setupApi.chooseFolder(folder);
			if (chosen) setFolder(chosen);
		}
	}
}