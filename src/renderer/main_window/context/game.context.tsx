import { createContext, PropsWithChildren, useContext } from "react";
import { gameApi } from "@/api/game.api";
import { GameActivities, GameActivity } from "@/renderer/main_window/interfaces/game.interface";
import { useBackendState } from "@/shared/hooks/backend-state.use";

const NOTHING: GameActivities = {}

const GameContext = createContext(NOTHING);

export const GameProvider = ({ children }: PropsWithChildren) => (
	<GameContext.Provider value={useBackendState(gameApi, NOTHING)}>{children}</GameContext.Provider>
);

GameProvider.displayName = "GameProvider";

export const useGameActivity = (id: string): GameActivity | null => useContext(GameContext)[id] ?? null;

export const useIsGameBusy = (): boolean => Object.values(useContext(GameContext)).some(({ kind }) => kind !== "failed");