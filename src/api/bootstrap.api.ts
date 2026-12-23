import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { BootstrapState } from "@/renderer/bootstrap_window/interfaces/bootstrap.interface";

export const bootstrapApi = {
	getState: () => invoke<BootstrapState>("get_bootstrap_state"),
	onState: (callback: (state: BootstrapState) => void) => listen<BootstrapState>("bootstrap:state", ({ payload }) => callback(payload)),
	retry: () => invoke<void>("retry_bootstrap"),
	openOffline: () => invoke<void>("open_offline")
}