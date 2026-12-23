import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { LiveState } from "@/renderer/main_window/interfaces/live.interface";

export const liveApi = {
	getState: () => invoke<LiveState>("get_live_state"),
	onState: (callback: (state: LiveState) => void) => listen<LiveState>("live:state", ({ payload }) => callback(payload))
}