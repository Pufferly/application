import { invoke } from "@tauri-apps/api/core";
import { Holiday } from "@/renderer/main_window/interfaces/holiday.interface";

export const holidaysApi = {
	getAll: () => invoke<Holiday[]>("get_holidays"),
	getImage: (path: string) => invoke<string>("get_holiday_image", { path })
}