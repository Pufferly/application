import { useTranslation } from "react-i18next";
import { AuthLayout } from "@/layouts/auth/auth.layout";

export const AuthStartRoute = () => {
	const { t } = useTranslation();

	return (
		<AuthLayout
			title={t("auth-start.title")}
			text={t("auth-start.text")}
		/>
	);
}

AuthStartRoute.displayName = "AuthStartRoute";