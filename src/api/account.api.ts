import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { AccountState } from "@/renderer/main_window/interfaces/account.interface";

export const accountApi = {
	getState: () => invoke<AccountState>("get_account_state"),
	onState: (callback: (state: AccountState) => void) => listen<AccountState>("account:state", ({ payload }) => callback(payload)),
	signIn: (login: string, password: string) => invoke<void>("sign_in", { login, password }),
	signOut: () => invoke<void>("sign_out"),
	openPanel: () => invoke<void>("open_panel")
}