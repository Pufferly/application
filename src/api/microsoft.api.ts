import { invoke } from "@tauri-apps/api/core";
import { NewPlayer } from "@/renderer/main_window/interfaces/microsoft.interface";

export const microsoftApi = {
	start: () => invoke<{ userCode: string }>("start_microsoft_sign_in"),
	openPage: () => invoke<void>("open_microsoft_page"),
	wait: () => invoke<void>("wait_microsoft_sign_in"),
	finish: () => invoke<NewPlayer | null>("finish_microsoft_sign_in"),
	signUp: (locale: string, termsVersion: string) => invoke<void>("sign_up_with_microsoft", { locale, termsVersion }),
	cancel: () => invoke<void>("cancel_microsoft_sign_in")
}