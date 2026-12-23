import { invoke } from "@tauri-apps/api/core";

export const passwordResetApi = {
	start: (email: string) => invoke<{ resetToken: string }>("start_password_reset", { email }),
	resend: (resetToken: string) => invoke<void>("resend_password_reset", { resetToken }),
	verify: (resetToken: string, code: string) => invoke<void>("verify_password_reset", { resetToken, code }),
	complete: (resetToken: string, password: string) => invoke<void>("complete_password_reset", { resetToken, password }),
	cancel: (resetToken: string) => invoke<void>("cancel_password_reset", { resetToken })
}