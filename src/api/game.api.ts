import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { GameActivities } from "@/renderer/main_window/interfaces/game.interface";

export const gameApi = {
	getState: () => invoke<GameActivities>("get_game_activities"),
	onState: (callback: (activities: GameActivities) => void) => listen<GameActivities>("game:activities", ({ payload }) => callback(payload)),
	play: (id: string) => invoke<void>("play_game", { id }),
	stop: (id: string) => invoke<void>("stop_game", { id }),
	openLogs: (id: string) => invoke<void>("open_game_logs", { id })
}