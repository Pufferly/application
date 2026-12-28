import { useState } from "react";
import { gameApi } from "@/api/game.api";
import { useGameActivity } from "@/renderer/main_window/context/game.context";
import { GameActivity } from "@/renderer/main_window/interfaces/game.interface";

const NOT_STARTED: GameActivity = { kind: "failed", code: "not-started" }

export const useGameLaunch = (id: string) => {
	const current = useGameActivity(id);
	const [isRefused, setIsRefused] = useState(false);
	const activity = current ?? (isRefused ? NOT_STARTED : null);

	const play = () => {
		setIsRefused(false);
		void gameApi.play(id).catch(() => setIsRefused(true));
	}

	return {
		activity,
		isIdle: !activity || activity.kind === "failed",
		play,
		stop: () => void gameApi.stop(id).catch(() => undefined),
		openLogs: () => void gameApi.openLogs(id).catch(() => undefined)
	}
}