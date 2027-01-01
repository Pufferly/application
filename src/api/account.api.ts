import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { AccountDetails, AccountState } from "@/renderer/main_window/interfaces/account.interface";

export const accountApi = {
	getState: () => invoke<AccountState>("get_account_state"),
	onState: (callback: (state: AccountState) => void) => listen<AccountState>("account:state", ({ payload }) => callback(payload)),
	signIn: (login: string, password: string) => invoke<void>("sign_in", { login, password }),
	signOut: () => invoke<void>("sign_out"),
	acceptTerms: (version: string) => invoke<void>("accept_terms", { version }),
	getDetails: () => invoke<AccountDetails>("get_account_details"),
	remove: (proof: string) => invoke<void>("delete_account", { proof }),
	restore: (restoreToken: string) => invoke<void>("restore_account", { restoreToken })
}