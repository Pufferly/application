import { Holiday } from "@pufferly/holiday";
import { invoke } from "@tauri-apps/api/core";

export const holidaysApi = {
	getAll: () => invoke<Holiday[]>("get_holidays"),
	getImage: (path: string) => invoke<string>("get_holiday_image", { path }),
	setIcon: (path: string | null, until: number) => invoke<void>("set_holiday_icon", { path, until })
}