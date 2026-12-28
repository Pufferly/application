import { createContext, PropsWithChildren, useContext } from "react";
import { packInstallsApi } from "@/api/catalog.api";
import { PackInstall } from "@/renderer/main_window/interfaces/catalog.interface";
import { useBackendState } from "@/shared/hooks/backend-state.use";

const NOTHING: PackInstall[] = [];

const PackInstallsContext = createContext(NOTHING);

export const PackInstallsProvider = ({ children }: PropsWithChildren) => (
	<PackInstallsContext.Provider value={useBackendState(packInstallsApi, NOTHING)}>{children}</PackInstallsContext.Provider>
);

PackInstallsProvider.displayName = "PackInstallsProvider";

export const usePackInstalls = () => useContext(PackInstallsContext);