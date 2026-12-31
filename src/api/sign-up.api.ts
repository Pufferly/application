import { invoke } from "@tauri-apps/api/core";
import { NewAccount } from "@/renderer/main_window/interfaces/sign-up.interface";

export const signUpApi = {
	termsVersion: () => invoke<string>("get_terms_version"),
	isNicknameTaken: (nickname: string) => invoke<boolean>("is_nickname_taken", { nickname }),
	start: (account: NewAccount) => invoke<{ pendingToken: string }>("start_sign_up", { account }),
	resend: (pendingToken: string) => invoke<void>("resend_sign_up", { pendingToken }),
	verify: (pendingToken: string, code: string) => invoke<void>("verify_sign_up", { pendingToken, code }),
	cancel: (pendingToken: string) => invoke<void>("cancel_sign_up", { pendingToken })
}