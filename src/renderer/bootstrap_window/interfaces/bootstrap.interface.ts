export type BootstrapStage = "starting" | "server-connecting" | "updates-checking" | "updates-downloading" | "updates-installing" | "opening";
export type BootstrapError = "no-connection" | "server-unavailable" | "update-failed";

export interface BootstrapDownload {
	done: number;
	total: number;
}

export interface BootstrapState {
	stage: BootstrapStage;
	progress: number;
	download: BootstrapDownload | null;
	error: BootstrapError | null;
}