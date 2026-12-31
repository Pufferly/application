import { SETUP_STEPS } from "@/renderer/setup_window/constants/setup.constant";

export interface Setup {
	task: "install" | "uninstall";
	version: string;
	folder: string;
	dataFolder: string;
	size: number;
	found: { version: string; order: -1 | 0 | 1 } | null;
}

export interface FolderState {
	free: number | null;
	problem: "no-space" | "no-access" | null;
}

export interface Places {
	desktop: boolean;
	startMenu: boolean;
	autostart: boolean;
}

export type SetupStep = typeof SETUP_STEPS[number];

export interface SetupProgress {
	step: SetupStep;
	percent: number;
}

export interface SetupFailure {
	code: "not-unpacked" | "not-installed" | "not-removed" | "data-in-use";
	details: string;
}

export type InstallScreen = "welcome" | "found" | "folder" | "progress" | "done" | "failed";
export type UninstallScreen = "question" | "open" | "progress" | "done" | "failed";