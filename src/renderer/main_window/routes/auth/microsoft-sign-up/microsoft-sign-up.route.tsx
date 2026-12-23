import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { Navigate, useNavigate } from "react-router";
import { microsoftApi } from "@/api/microsoft.api";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { useAuthNotice } from "@/renderer/main_window/hooks/auth-notice.use";
import { useMicrosoftSignUp } from "@/renderer/main_window/hooks/microsoft-sign-up.use";
import { useRouteState } from "@/renderer/main_window/hooks/route-state.use";
import { NewPlayer } from "@/renderer/main_window/interfaces/microsoft.interface";
import { AuthForm } from "@/renderer/main_window/layout/route/auth-route/auth-form.parts";
import { AuthRoute } from "@/renderer/main_window/layout/route/auth-route/auth-route.parts";
import { MicrosoftSignUp } from "@/renderer/main_window/routes/auth/microsoft-sign-up/microsoft-sign-up.parts";
import { NoticeWidget } from "@/renderer/main_window/widget/notice/notice.widget";
import { TermsWidget } from "@/renderer/main_window/widget/terms/terms.widget";

const SignUp = ({ player }: { player: NewPlayer }) => {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const { error, isLoading, isAccepted, accept, submit } = useMicrosoftSignUp();
	const { notice, isOffline } = useAuthNotice(error);

	const goBack = useCallback(() => {
		void microsoftApi.cancel();
		void navigate(ROUTES.auth);
	}, [navigate]);

	return (
		<AuthRoute.Card
			title={t("microsoft-sign-up.title")}
			text={t("microsoft-sign-up.text")}
			onBack={goBack}
		>
			<div>
				<NoticeWidget {...notice} />
				<AuthForm.Root
					isReady={isAccepted && !isOffline}
					onSubmit={submit}
				>
					<MicrosoftSignUp.Player {...player} />
					<TermsWidget
						text="terms.accept-with-age"
						isAccepted={isAccepted}
						onChange={accept}
					/>
					<AuthForm.Footer>
						<AuthForm.Switch
							question={t("microsoft-sign-up.question")}
							action={t("microsoft-sign-up.other-way")}
							onPress={goBack}
						/>
						<AuthForm.Submit
							text={t("sign-up.submit")}
							isOffline={isOffline}
							isLoading={isLoading}
							disabledReason={isAccepted ? null : t("sign-up.not-accepted")}
						/>
					</AuthForm.Footer>
				</AuthForm.Root>
			</div>
		</AuthRoute.Card>
	);
}

SignUp.displayName = "MicrosoftSignUp";

export const MicrosoftSignUpRoute = () => {
	const player = useRouteState<NewPlayer>();
	if (player) return <SignUp player={player} />;

	return (
		<Navigate
			to={ROUTES.microsoft}
			replace
		/>
	);
}

MicrosoftSignUpRoute.displayName = "MicrosoftSignUpRoute";