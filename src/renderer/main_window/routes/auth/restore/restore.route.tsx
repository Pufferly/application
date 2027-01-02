import { useTranslation } from "react-i18next";
import { ArrowRightCircleIcon } from "@/assets/icons/iconly/bulk";
import { useAccountRestore } from "@/renderer/main_window/hooks/account-restore.use";
import { useAuthNotice } from "@/renderer/main_window/hooks/auth-notice.use";
import { useRouteState } from "@/renderer/main_window/hooks/route-state.use";
import { ApiError } from "@/renderer/main_window/interfaces/api-error.interface";
import { AuthRoute } from "@/renderer/main_window/layout/route/auth-route/auth-route.parts";
import styles from "@/renderer/main_window/routes/auth/restore/restore.module.scss";
import { longDate } from "@/renderer/main_window/utils/long-date.util";
import { NoticeWidget } from "@/renderer/main_window/widget/notice/notice.widget";
import { ButtonWidget } from "@/shared/widget";

export const RestoreRoute = () => {
	const { t, i18n } = useTranslation();
	const deletion = useRouteState<ApiError>();
	const { error, isLoading, isOver, restore, leave } = useAccountRestore(deletion);
	const { notice, isOffline } = useAuthNotice(error);
	const date = deletion?.until ? longDate(i18n.language, deletion.until) : "";
	const question = { text: t("restore.notice", { name: deletion?.name, date }), kind: "warning" as const }

	return (
		<AuthRoute.Card
			title={t("restore.title")}
			text={t("restore.text")}
			onBack={leave}
		>
			<div>
				<NoticeWidget {...notice.text ? notice : question} />
				<div className={styles["restore"]}>
					{isOver ? (
						<ButtonWidget
							text={t("restore.again")}
							variant="primary"
							size="medium"
							endIcon={ArrowRightCircleIcon}
							isWide
							onPress={leave}
						/>
					) : (
						<>
							<ButtonWidget
								text={t("restore.submit")}
								variant="primary"
								size="medium"
								endIcon={ArrowRightCircleIcon}
								isWide
								isDisabled={isOffline}
								isLoading={isLoading}
								onPress={restore}
							/>
							<ButtonWidget
								text={t("restore.cancel")}
								variant="secondary"
								size="medium"
								isWide
								onPress={leave}
							/>
						</>
					)}
				</div>
			</div>
		</AuthRoute.Card>
	);
}

RestoreRoute.displayName = "RestoreRoute";