import { createContext, PropsWithChildren, useContext } from "react";
import { liveApi } from "@/api/live.api";
import { LiveState } from "@/renderer/main_window/interfaces/live.interface";
import { useBackendState } from "@/shared/hooks/backend-state.use";

const CONNECTING: LiveState = { status: "connecting", topics: {} }

const LiveContext = createContext(CONNECTING);

export const LiveProvider = ({ children }: PropsWithChildren) => (
	<LiveContext.Provider value={useBackendState(liveApi, CONNECTING)}>{children}</LiveContext.Provider>
);

LiveProvider.displayName = "LiveProvider";

export const useLive = (): LiveState => useContext(LiveContext);