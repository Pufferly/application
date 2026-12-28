import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { PanelQuestion } from "@/renderer/main_window/interfaces/panel.interface";

export const panelApi = {
	open: () => invoke<void>("open_panel"),
	answer: (id: string, isAllowed: boolean) => invoke<void>("answer_panel", { id, isAllowed }),
	onQuestion: (callback: (question: PanelQuestion) => void) => listen<PanelQuestion>("panel:question", ({ payload }) => callback(payload))
}