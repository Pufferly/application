import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { EMAIL_LENGTH, NEW_PASSWORD_LENGTH } from "@/renderer/main_window/constants/auth.constant";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { BIRTH_DATE_LENGTH, MIN_AGE, NICKNAME_LENGTH } from "@/renderer/main_window/constants/sign-up.constant";
import { useAuthNotice } from "@/renderer/main_window/hooks/auth-notice.use";
import { useRouteState } from "@/renderer/main_window/hooks/route-state.use";
import { useSignUpForm } from "@/renderer/main_window/hooks/sign-up-form.use";
import { SignUpState } from "@/renderer/main_window/interfaces/auth-state.interface";
import { SignUpField } from "@/renderer/main_window/interfaces/sign-up.interface";
import { AuthForm } from "@/renderer/main_window/layout/route/auth-route/auth-form.parts";
import { AuthRoute } from "@/renderer/main_window/layout/route/auth-route/auth-route.parts";
import { NoticeWidget } from "@/renderer/main_window/widget/notice/notice.widget";
import { PasswordFieldWidget } from "@/renderer/main_window/widget/password-field/password-field.widget";
import { TermsWidget } from "@/renderer/main_window/widget/terms/terms.widget";
import { InputFloatingWidget } from "@/shared/widget";

export const SignUpRoute = () => {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const initial = useRouteState<SignUpState>();
	const { values, errors, error, isLoading, isFilled, isAccepted, accept, change, submit } = useSignUpForm(initial);
	const { notice, isOffline } = useAuthNotice(error);
	const openSignIn = useCallback(() => void navigate(ROUTES.signIn), [navigate]);
	const notReady = isFilled ? "not-accepted" : "not-filled";
	const isReady = isFilled && isAccepted;

	const fieldProps = (name: SignUpField) => {
		const problem = errors[name];
		return { name, value: values[name], error: problem ? t(`field-errors.${problem}`, { age: MIN_AGE }) : null, onChange: change(name) }
	}

	return (
		<AuthRoute.Card
			title={t("sign-up.title")}
			text={t("sign-up.text")}
			isTall
			onBack={openSignIn}
		>
			<div>
				<NoticeWidget {...notice} />
				<AuthForm.Root
					isReady={isReady && !isOffline}
					onSubmit={submit}
				>
					<AuthForm.Fields>
						<InputFloatingWidget
							{...fieldProps("email")}
							label={t("sign-up.email")}
							maxLength={EMAIL_LENGTH}
							isAutoFocused
						/>
						<AuthForm.Row>
							<InputFloatingWidget
								{...fieldProps("nickname")}
								label={t("sign-up.nickname")}
								maxLength={NICKNAME_LENGTH}
							/>
							<InputFloatingWidget
								{...fieldProps("birthDate")}
								label={t("sign-up.birth-date")}
								hint={t("sign-up.birth-date-hint")}
								maxLength={BIRTH_DATE_LENGTH}
							/>
						</AuthForm.Row>
						<PasswordFieldWidget
							{...fieldProps("password")}
							label={t("sign-up.password")}
							maxLength={NEW_PASSWORD_LENGTH}
						/>
					</AuthForm.Fields>
					<TermsWidget
						text="terms.accept"
						isAccepted={isAccepted}
						onChange={accept}
					/>
					<AuthForm.Footer>
						<AuthForm.Switch
							question={t("sign-up.have-account")}
							action={t("sign-up.sign-in")}
							onPress={openSignIn}
						/>
						<AuthForm.Submit
							text={t("sign-up.submit")}
							isOffline={isOffline}
							isLoading={isLoading}
							disabledReason={isReady ? null : t(`sign-up.${notReady}`)}
						/>
					</AuthForm.Footer>
				</AuthForm.Root>
			</div>
		</AuthRoute.Card>
	);
}

SignUpRoute.displayName = "SignUpRoute";