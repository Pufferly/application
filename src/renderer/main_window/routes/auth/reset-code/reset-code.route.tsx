import { useCallback } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Navigate, useNavigate } from "react-router";
import { passwordResetApi } from "@/api/password-reset.api";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { useAuthNotice } from "@/renderer/main_window/hooks/auth-notice.use";
import { useResetCodeForm } from "@/renderer/main_window/hooks/reset-code-form.use";
import { useRouteState } from "@/renderer/main_window/hooks/route-state.use";
import { ForgotPasswordState, ResetCodeState } from "@/renderer/main_window/interfaces/auth-state.interface";
import { AuthForm } from "@/renderer/main_window/layout/route/auth-route/auth-form.parts";
import { AuthRoute } from "@/renderer/main_window/layout/route/auth-route/auth-route.parts";
import { NoticeWidget } from "@/renderer/main_window/widget/notice/notice.widget";
import { ResendCodeWidget } from "@/renderer/main_window/widget/resend-code/resend-code.widget";
import { VerificationCodeWidget } from "@/shared/widget";

const ResetCode = ({ initial }: { initial: ResetCodeState }) => {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const { email, resetToken } = initial;
	const { code, error, isLoading, isFilled, isResent, resendAt, changeCode, resend, submit } = useResetCodeForm(initial);
	const { notice, isOffline } = useAuthNotice(error, isResent ? t("resend-code.sent") : null);

	const leave = useCallback((route: string, state?: ForgotPasswordState) => {
		void passwordResetApi.cancel(resetToken).catch(() => undefined);
		void navigate(route, { replace: true, state });
	}, [navigate, resetToken]);
	const goBack = useCallback(() => leave(ROUTES.forgotPassword, { email, error: null }), [leave, email]);

	return (
		<AuthRoute.Card
			title={t("reset-code.title")}
			text={
				<Trans
					t={t}
					i18nKey="reset-code.text"
					values={{ email }}
					components={{ email: <b /> }}
				/>
			}
			onBack={goBack}
		>
			<div>
				<NoticeWidget {...notice} />
				<AuthForm.Root
					isReady={isFilled && !isOffline}
					onSubmit={submit}
				>
					<VerificationCodeWidget
						label={t("reset-code.label")}
						value={code}
						isWrong={error?.code === "wrong-code"}
						isDisabled={isLoading || isOffline}
						onChange={changeCode}
					/>
					<ResendCodeWidget
						availableAt={resendAt}
						isDisabled={isLoading || isOffline}
						onResend={resend}
					/>
					<AuthForm.Footer>
						<AuthForm.Switch
							question={t("password-reset.remembered")}
							action={t("password-reset.back")}
							onPress={() => leave(ROUTES.signIn)}
						/>
						<AuthForm.Submit
							text={t("reset-code.submit")}
							isOffline={isOffline}
							isLoading={isLoading}
							disabledReason={isFilled ? null : t("reset-code.not-filled")}
						/>
					</AuthForm.Footer>
				</AuthForm.Root>
			</div>
		</AuthRoute.Card>
	);
}

ResetCode.displayName = "ResetCode";

export const ResetCodeRoute = () => {
	const initial = useRouteState<ResetCodeState>();
	if (initial) return <ResetCode initial={initial} />;

	return (
		<Navigate
			to={ROUTES.forgotPassword}
			replace
		/>
	);
}

ResetCodeRoute.displayName = "ResetCodeRoute";