import { InstallScreen, Places } from "@/renderer/setup_window/interfaces/setup.interface";

export const SETUP_STEPS = ["files", "shortcuts", "check"] as const;
export const INSTALL_STAGES = ["welcome", "folder", "progress", "done"] as const;
export const USUAL_PLACES: Places = { desktop: true, startMenu: true, autostart: false }
export const STAGE_OF: Record<InstallScreen, number> = { welcome: 0, found: 0, folder: 1, progress: 2, failed: 2, done: 3 }