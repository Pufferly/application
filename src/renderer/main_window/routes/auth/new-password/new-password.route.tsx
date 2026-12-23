import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { Navigate, useNavigate } from "react-router";
import { passwordResetApi } from "@/api/password-reset.api";
import { NEW_PASSWORD_LENGTH } from "@/renderer/main_window/constants/auth.constant";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { useAuthNotice } from "@/renderer/main_window/hooks/auth-notice.use";
import { useNewPasswordForm } from "@/renderer/main_window/hooks/new-password-form.use";
import { useRouteState } from "@/renderer/main_window/hooks/route-state.use";
import { NewPasswordState } from "@/renderer/main_window/interfaces/auth-state.interface";
import { AuthForm } from "@/renderer/main_window/layout/route/auth-route/auth-form.parts";
import { AuthRoute } from "@/renderer/main_window/layout/route/auth-route/auth-route.parts";
import { NoticeWidget } from "@/renderer/main_window/widget/notice/notice.widget";
import { PasswordFieldWidget } from "@/renderer/main_window/widget/password-field/password-field.widget";

const NewPassword = ({ initial }: { initial: NewPasswordState }) => {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const {
		password, repeated, passwordError, isDifferent, error, isLoading, isFilled, changePassword, changeRepeated, submit
	} = useNewPasswordForm(initial);
	const { notice, isOffline } = useAuthNotice(error);

	const openSignIn = useCallback(() => {
		void passwordResetApi.cancel(initial.resetToken).catch(() => undefined);
		void navigate(ROUTES.signIn, { replace: true });
	}, [navigate, initial]);

	return (
		<AuthRoute.Card
			title={t("new-password.title")}
			text={t("new-password.text")}
			onBack={openSignIn}
		>
			<div>
				<NoticeWidget {...notice} />
				<AuthForm.Root
					isReady={isFilled && !isOffline}
					onSubmit={submit}
				>
					<AuthForm.Fields>
						<PasswordFieldWidget
							label={t("new-password.password")}
							name="new-password"
							value={password}
							error={passwordError && t(`field-errors.${passwordError}`)}
							maxLength={NEW_PASSWORD_LENGTH}
							isAutoFocused
							onChange={changePassword}
						/>
						<PasswordFieldWidget
							label={t("new-password.repeated")}
							name="repeated-password"
							value={repeated}
							error={isDifferent ? t("new-password.mismatch") : null}
							maxLength={NEW_PASSWORD_LENGTH}
							onChange={changeRepeated}
						/>
					</AuthForm.Fields>
					<AuthForm.Footer>
						<AuthForm.Switch
							question={t("new-password.changed-mind")}
							action={t("password-reset.back")}
							onPress={openSignIn}
						/>
						<AuthForm.Submit
							text={t("new-password.submit")}
							isOffline={isOffline}
							isLoading={isLoading}
							disabledReason={isFilled ? null : t("new-password.not-filled")}
						/>
					</AuthForm.Footer>
				</AuthForm.Root>
			</div>
		</AuthRoute.Card>
	);
}

NewPassword.displayName = "NewPassword";

export const NewPasswordRoute = () => {
	const initial = useRouteState<NewPasswordState>();
	if (initial) return <NewPassword initial={initial} />;

	return (
		<Navigate
			to={ROUTES.forgotPassword}
			replace
		/>
	);
}

NewPasswordRoute.displayName = "NewPasswordRoute";