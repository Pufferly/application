import { useTranslation } from "react-i18next";
import { accountApi } from "@/api/account.api";
import { useAccount } from "@/renderer/main_window/context/account.context";
import { AuthRoute } from "@/renderer/main_window/layout/route/auth-route/auth-route.parts";
import { ButtonWidget } from "@/shared/widget";

export const HomeRoute = () => {
	const { t } = useTranslation();
	const { profile } = useAccount();

	return (
		<AuthRoute.Card
			title={profile?.nickname ?? profile?.minecraftName ?? "Pufferly"}
			text={t("home.signed-in")}
		>
			<ButtonWidget
				text={t("home.sign-out")}
				variant="secondary"
				size="medium"
				isWide
				onPress={() => void accountApi.signOut()}
			/>
		</AuthRoute.Card>
	);
}

HomeRoute.displayName = "HomeRoute";