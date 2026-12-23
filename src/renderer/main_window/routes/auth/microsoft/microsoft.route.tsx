import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { microsoftApi } from "@/api/microsoft.api";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { useAuthNotice } from "@/renderer/main_window/hooks/auth-notice.use";
import { useMicrosoftSignIn } from "@/renderer/main_window/hooks/microsoft-sign-in.use";
import { useRouteState } from "@/renderer/main_window/hooks/route-state.use";
import { MicrosoftState } from "@/renderer/main_window/interfaces/microsoft.interface";
import { AuthRoute } from "@/renderer/main_window/layout/route/auth-route/auth-route.parts";
import { Microsoft } from "@/renderer/main_window/routes/auth/microsoft/microsoft.parts";
import { NoticeWidget } from "@/renderer/main_window/widget/notice/notice.widget";

const OTHER_ACCOUNT = ["minecraft-not-owned", "minecraft-refused", "xbox-banned", "xbox-child", "xbox-country", "xbox-no-account"];

export const MicrosoftRoute = () => {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const initial = useRouteState<MicrosoftState>();
	const { stage, error, userCode, isLoading, retry } = useMicrosoftSignIn(initial?.error ?? null);
	const { notice, isOffline } = useAuthNotice(error);
	const needsOther = OTHER_ACCOUNT.includes(error?.code ?? "");
	const retryKind = error?.code === "microsoft-expired" ? "new-code" : needsOther ? "other-account" : "retry";

	const leaveTo = useCallback((route: string) => {
		void microsoftApi.cancel();
		void navigate(route);
	}, [navigate]);

	const goBack = useCallback(() => leaveTo(ROUTES.auth), [leaveTo]);

	return (
		<AuthRoute.Card
			title={t("microsoft.title")}
			text={t("microsoft.text")}
			onBack={goBack}
		>
			<div>
				<NoticeWidget {...notice} />
				{stage === "loading" && <Microsoft.Waiting text={t("microsoft.loading")} />}
				{stage === "code" && <Microsoft.Code userCode={userCode} />}
				{stage === "signing" && <Microsoft.Waiting text={t("microsoft.signing")} />}
				{stage === "failed" && (
					<Microsoft.Failed
						retryText={t(`microsoft.${retryKind}`)}
						isOffline={isOffline}
						isLoading={isLoading}
						onRetry={retry}
						onSignIn={needsOther || error?.code === "microsoft-unavailable" ? () => leaveTo(ROUTES.signIn) : undefined}
					/>
				)}
			</div>
		</AuthRoute.Card>
	);
}

MicrosoftRoute.displayName = "MicrosoftRoute";