import { useTranslation } from "react-i18next";
import { AuthRouteLayout } from "@/renderer/main_window/layout/route/auth-route/auth-route.layout";

export const AuthStartRoute = () => {
	const { t } = useTranslation();

	return (
		<AuthRouteLayout
			title={t("auth-start.title")}
			text={t("auth-start.text")}
		/>
	);
}

AuthStartRoute.displayName = "AuthStartRoute";