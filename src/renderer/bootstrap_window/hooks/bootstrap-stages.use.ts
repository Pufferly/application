import { bootstrapApi } from "@/api/bootstrap.api";
import { BootstrapState } from "@/renderer/bootstrap_window/interfaces/bootstrap.interface";
import { useBackendState } from "@/shared/hooks/backend-state.use";

const STARTING: BootstrapState = { stage: "starting", progress: 0, download: null, error: null }

export const useBootstrapStages = (): BootstrapState => useBackendState(bootstrapApi, STARTING);