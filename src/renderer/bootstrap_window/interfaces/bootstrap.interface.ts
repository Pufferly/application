export type BootstrapStage = "starting" | "server-connecting" | "opening";
export type BootstrapError = "no-connection" | "server-unavailable";

export interface BootstrapState {
	stage: BootstrapStage;
	progress: number;
	error: BootstrapError | null;
}