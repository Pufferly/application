import { getCurrentWindow } from "@tauri-apps/api/window";

export const windowApi = {
	minimize: () => getCurrentWindow().minimize(),
	toggleMaximize: () => getCurrentWindow().toggleMaximize(),
	close: () => getCurrentWindow().close(),
	isMaximized: () => getCurrentWindow().isMaximized(),
	onResize: (callback: () => void) => getCurrentWindow().onResized(callback)
}