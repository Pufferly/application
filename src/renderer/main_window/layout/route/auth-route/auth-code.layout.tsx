import { Trans, useTranslation } from "react-i18next";
import { useAuthNotice } from "@/renderer/main_window/hooks/auth-notice.use";
import { CodeFormOptions, useCodeForm } from "@/renderer/main_window/hooks/code-form.use";
import { AuthForm } from "@/renderer/main_window/layout/route/auth-route/auth-form.parts";
import { AuthRoute } from "@/renderer/main_window/layout/route/auth-route/auth-route.parts";
import { NoticeWidget } from "@/renderer/main_window/widget/notice/notice.widget";
import { ResendCodeWidget } from "@/renderer/main_window/widget/resend-code/resend-code.widget";
import { VerificationCodeWidget } from "@/shared/widget";

interface AuthCodeLayoutProps extends CodeFormOptions {
	texts: "reset-code" | "sign-up-code";
	onBack: () => void;
	onSwitch: () => void;
}

export const AuthCodeLayout = ({ texts, onBack, onSwitch, ...options }: AuthCodeLayoutProps) => {
	const { t } = useTranslation();
	const { code, error, isLoading, isFilled, isResent, resendAt, changeCode, resend, submit } = useCodeForm(options);
	const { notice, isOffline } = useAuthNotice(error, isResent ? t("resend-code.sent") : null);

	return (
		<AuthRoute.Card
			title={t(`${texts}.title`)}
			text={
				<Trans
					t={t}
					i18nKey={`${texts}.text`}
					values={{ email: options.state.email }}
					components={{ email: <b /> }}
				/>
			}
			onBack={onBack}
		>
			<div>
				<NoticeWidget {...notice} />
				<AuthForm.Root
					isReady={isFilled && !isOffline}
					onSubmit={submit}
				>
					<VerificationCodeWidget
						label={t("verification-code.label")}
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
							question={t(`${texts}.question`)}
							action={t(`${texts}.action`)}
							onPress={onSwitch}
						/>
						<AuthForm.Submit
							text={t(`${texts}.submit`)}
							isOffline={isOffline}
							isLoading={isLoading}
							disabledReason={isFilled ? null : t("verification-code.not-filled")}
						/>
					</AuthForm.Footer>
				</AuthForm.Root>
			</div>
		</AuthRoute.Card>
	);
}

AuthCodeLayout.displayName = "AuthCodeLayout";