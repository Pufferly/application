import { invoke } from "@tauri-apps/api/core";
import { RoleIcons } from "@/renderer/main_window/interfaces/account.interface";

export const roleIconsApi = {
	getAll: () => invoke<RoleIcons>("get_role_icons")
}