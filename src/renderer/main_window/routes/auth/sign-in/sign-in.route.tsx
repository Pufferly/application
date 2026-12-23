import { FormEvent, useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { ArrowRightCircleIcon } from "@/assets/icons/iconly/bulk";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { useServiceNotice } from "@/renderer/main_window/hooks/service-notice.use";
import { AuthRoute } from "@/renderer/main_window/layout/route/auth-route/auth-route.parts";
import styles from "@/renderer/main_window/routes/auth/sign-in/sign-in.module.scss";
import { SignIn } from "@/renderer/main_window/routes/auth/sign-in/sign-in.parts";
import { NoticeWidget } from "@/renderer/main_window/widget/notice/notice.widget";
import { PasswordFieldWidget } from "@/renderer/main_window/widget/password-field/password-field.widget";
import { ButtonWidget, InputFloatingWidget } from "@/shared/widget";

export const SignInRoute = () => {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const { notice, isOffline } = useServiceNotice();
	const [login, setLogin] = useState("");
	const [password, setPassword] = useState("");
	const isFilled = login.trim() !== "" && password !== "";
	const goBack = useCallback(() => void navigate(ROUTES.auth), [navigate]);

	return (
		<AuthRoute.Card
			title={t("sign-in.title")}
			text={t("sign-in.text")}
			onBack={goBack}
		>
			<div>
				<NoticeWidget text={notice} />
				<form
					className={styles["sign-in__form"]}
					noValidate
					onSubmit={(event: FormEvent) => event.preventDefault()}
				>
					<div className={styles["sign-in__fields"]}>
						<InputFloatingWidget
							label={t("sign-in.login")}
							name="login"
							value={login}
							maxLength={254}
							isAutoFocused
							onChange={setLogin}
						/>
						<PasswordFieldWidget
							label={t("sign-in.password")}
							name="password"
							value={password}
							maxLength={128}
							onChange={setPassword}
						/>
					</div>
					<div className={styles["sign-in__forgot"]}>
						<SignIn.SoonLink text={t("sign-in.forgot-password")} />
					</div>
					<div className={styles["sign-in__footer"]}>
						<SignIn.SignUpOffer />
						<ButtonWidget
							type="submit"
							text={t("sign-in.submit")}
							variant="primary"
							size="medium"
							icon={ArrowRightCircleIcon}
							isDisabled={isOffline}
							disabledReason={isFilled || isOffline ? undefined : t("sign-in.not-filled")}
						/>
					</div>
				</form>
			</div>
		</AuthRoute.Card>
	);
}

SignInRoute.displayName = "SignInRoute";