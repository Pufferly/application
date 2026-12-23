import { invoke } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";

export const windowApi = {
	minimize: () => getCurrentWindow().minimize(),
	toggleMaximize: () => getCurrentWindow().toggleMaximize(),
	close: () => getCurrentWindow().close(),
	isMaximized: () => getCurrentWindow().isMaximized(),
	showMenu: () => invoke<void>("show_window_menu"),
	onResize: (callback: () => void) => getCurrentWindow().onResized(callback)
}