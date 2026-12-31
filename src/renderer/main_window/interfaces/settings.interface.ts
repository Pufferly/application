export type AfterLaunch = "minimize" | "close" | "nothing";

export interface Settings {
	isRamAuto: boolean;
	ramMb: number;
	windowWidth: number;
	windowHeight: number;
	isFullscreen: boolean;
	afterLaunch: AfterLaunch;
	isDiscordStatusEnabled: boolean;
}

export interface SettingsInfo {
	settings: Settings;
	mostRamMb: number;
	gameFolder: string;
}