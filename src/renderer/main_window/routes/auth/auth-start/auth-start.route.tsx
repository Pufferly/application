import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { ElyIcon, MicrosoftIcon } from "@/assets/icons/brand";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { useServiceNotice } from "@/renderer/main_window/hooks/service-notice.use";
import { AuthRoute } from "@/renderer/main_window/layout/route/auth-route/auth-route.parts";
import styles from "@/renderer/main_window/routes/auth/auth-start/auth-start.module.scss";
import { AuthStart } from "@/renderer/main_window/routes/auth/auth-start/auth-start.parts";
import { NoticeWidget } from "@/renderer/main_window/widget/notice/notice.widget";
import { LogoMarkWidget } from "@/shared/widget";

export const AuthStartRoute = () => {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const { notice, isOffline } = useServiceNotice();

	return (
		<AuthRoute.Card
			title={t("auth-start.title")}
			text={t("auth-start.text")}
		>
			<div>
				<NoticeWidget text={notice} />
				<div className={styles["options"]}>
					<AuthStart.Option
						icon={<LogoMarkWidget size={24} />}
						tile="dark"
						title={t("auth-start.pufferly.title")}
						text={t("auth-start.pufferly.text")}
						isDisabled={isOffline}
						isPrimary
						onPress={() => void navigate(ROUTES.signIn)}
					/>
					<AuthStart.Option
						icon={<MicrosoftIcon size={22} />}
						tile="light"
						title={t("auth-start.microsoft.title")}
						text={t("auth-start.microsoft.text")}
						isDisabled={isOffline}
					/>
					<AuthStart.Option
						icon={<ElyIcon size={40} />}
						title={t("auth-start.ely.title")}
						text={t("auth-start.ely.text")}
						disabledReason={t("auth.soon")}
					/>
				</div>
			</div>
		</AuthRoute.Card>
	);
}

AuthStartRoute.displayName = "AuthStartRoute";