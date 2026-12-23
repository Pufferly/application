import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { EMPTY_DRAFT, NICKNAME_LENGTH } from "@/renderer/main_window/constants/sign-up.constant";
import { useAuthNotice } from "@/renderer/main_window/hooks/auth-notice.use";
import { useRouteState } from "@/renderer/main_window/hooks/route-state.use";
import { useSignInForm } from "@/renderer/main_window/hooks/sign-in-form.use";
import { ForgotPasswordState, SignInState, SignUpState } from "@/renderer/main_window/interfaces/auth-state.interface";
import { AuthForm } from "@/renderer/main_window/layout/route/auth-route/auth-form.parts";
import { AuthRoute } from "@/renderer/main_window/layout/route/auth-route/auth-route.parts";
import { NoticeWidget } from "@/renderer/main_window/widget/notice/notice.widget";
import { PasswordFieldWidget } from "@/renderer/main_window/widget/password-field/password-field.widget";
import { InputFloatingWidget } from "@/shared/widget";

export const SignInRoute = () => {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const initial = useRouteState<SignInState>();
	const initialLogin = initial?.login ?? "";
	const { login, password, error, isLoading, isFilled, changeLogin, changePassword, submit } = useSignInForm(initialLogin);
	const { notice, isOffline } = useAuthNotice(error, initial?.success ? t(`sign-in.${initial.success}`) : null);
	const goBack = useCallback(() => void navigate(ROUTES.auth), [navigate]);

	const openForgotPassword = () => {
		const state: ForgotPasswordState = { email: login.includes("@") ? login.trim() : "", error: null }
		void navigate(ROUTES.forgotPassword, { state });
	}

	const openSignUp = () => {
		const text = login.trim();
		const isEmail = text.includes("@");
		const draft = { ...EMPTY_DRAFT, email: isEmail ? text : "", nickname: isEmail ? "" : text.slice(0, NICKNAME_LENGTH) }
		const state: SignUpState = { draft, error: null }
		void navigate(ROUTES.signUp, { state });
	}

	return (
		<AuthRoute.Card
			title={t("sign-in.title")}
			text={t("sign-in.text")}
			onBack={goBack}
		>
			<div>
				<NoticeWidget {...notice} />
				<AuthForm.Root
					isReady={isFilled && !isOffline}
					onSubmit={submit}
				>
					<AuthForm.Fields>
						<InputFloatingWidget
							label={t("sign-in.login")}
							name="login"
							value={login}
							maxLength={254}
							isAutoFocused={!initialLogin}
							onChange={changeLogin}
						/>
						<PasswordFieldWidget
							label={t("sign-in.password")}
							name="password"
							value={password}
							maxLength={128}
							isAutoFocused={initialLogin !== ""}
							onChange={changePassword}
						/>
					</AuthForm.Fields>
					<AuthForm.Aside>
						<AuthForm.Link
							text={t("sign-in.forgot-password")}
							onPress={openForgotPassword}
						/>
					</AuthForm.Aside>
					<AuthForm.Footer>
						<AuthForm.Switch
							question={t("sign-in.no-account")}
							action={t("sign-in.sign-up")}
							onPress={openSignUp}
						/>
						<AuthForm.Submit
							text={t("sign-in.submit")}
							isOffline={isOffline}
							isLoading={isLoading}
							disabledReason={isFilled ? null : t("sign-in.not-filled")}
						/>
					</AuthForm.Footer>
				</AuthForm.Root>
			</div>
		</AuthRoute.Card>
	);
}

SignInRoute.displayName = "SignInRoute";