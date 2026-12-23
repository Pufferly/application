import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { EMAIL_LENGTH } from "@/renderer/main_window/constants/auth.constant";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { useAuthNotice } from "@/renderer/main_window/hooks/auth-notice.use";
import { useForgotPasswordForm } from "@/renderer/main_window/hooks/forgot-password-form.use";
import { useRouteState } from "@/renderer/main_window/hooks/route-state.use";
import { ForgotPasswordState } from "@/renderer/main_window/interfaces/auth-state.interface";
import { AuthForm } from "@/renderer/main_window/layout/route/auth-route/auth-form.parts";
import { AuthRoute } from "@/renderer/main_window/layout/route/auth-route/auth-route.parts";
import { NoticeWidget } from "@/renderer/main_window/widget/notice/notice.widget";
import { InputFloatingWidget } from "@/shared/widget";

export const ForgotPasswordRoute = () => {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const initial = useRouteState<ForgotPasswordState>();
	const { email, isEmailWrong, error, isLoading, changeEmail, submit } = useForgotPasswordForm(initial);
	const { notice, isOffline } = useAuthNotice(error);
	const openSignIn = useCallback(() => void navigate(ROUTES.signIn), [navigate]);

	return (
		<AuthRoute.Card
			title={t("forgot-password.title")}
			text={t("forgot-password.text")}
			onBack={openSignIn}
		>
			<div>
				<NoticeWidget {...notice} />
				<AuthForm.Root
					isReady={email.trim() !== "" && !isOffline}
					onSubmit={submit}
				>
					<AuthForm.Fields>
						<InputFloatingWidget
							label={t("forgot-password.email")}
							name="email"
							value={email}
							error={isEmailWrong ? t("forgot-password.wrong-email") : null}
							maxLength={EMAIL_LENGTH}
							isAutoFocused
							onChange={changeEmail}
						/>
					</AuthForm.Fields>
					<AuthForm.Footer>
						<AuthForm.Switch
							question={t("password-reset.remembered")}
							action={t("password-reset.back")}
							onPress={openSignIn}
						/>
						<AuthForm.Submit
							text={t("forgot-password.submit")}
							isOffline={isOffline}
							isLoading={isLoading}
							disabledReason={email.trim() ? null : t("forgot-password.not-filled")}
						/>
					</AuthForm.Footer>
				</AuthForm.Root>
			</div>
		</AuthRoute.Card>
	);
}

ForgotPasswordRoute.displayName = "ForgotPasswordRoute";