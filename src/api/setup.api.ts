import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { FolderState, Places, Setup, SetupProgress } from "@/renderer/setup_window/interfaces/setup.interface";

export const setupApi = {
	get: () => invoke<Setup>("get_setup"),
	close: () => invoke<void>("close_setup"),
	checkFolder: (folder: string, needed: number) => invoke<FolderState>("check_setup_folder", { folder, needed }),
	chooseFolder: (folder: string) => invoke<string | null>("choose_setup_folder", { folder }),
	install: (folder: string, places: Places | null) => invoke<void>("install_launcher", { folder, places }),
	openInstalled: () => invoke<void>("open_installed"),
	getDataSize: () => invoke<number>("get_data_size"),
	isLauncherOpen: () => invoke<boolean>("is_launcher_open"),
	uninstall: (isWiping: boolean) => invoke<void>("uninstall_launcher", { isWiping }),
	openDataFolder: () => invoke<void>("open_data_folder"),
	onProgress: (callback: (progress: SetupProgress) => void) => listen<SetupProgress>("setup:progress", ({ payload }) => callback(payload))
}