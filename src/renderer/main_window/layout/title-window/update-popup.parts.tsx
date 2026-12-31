import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { settingsApi } from "@/api/settings.api";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { useIsGameBusy } from "@/renderer/main_window/context/game.context";
import styles from "@/renderer/main_window/layout/title-window/title-window.module.scss";
import { PopupWidget } from "@/renderer/main_window/widget/popup/popup.widget";
import { ButtonWidget } from "@/shared/widget";

interface UpdatePopupProps {
	version: string;
	onClose: () => void;
}

export const UpdatePopup = ({ version, onClose }: UpdatePopupProps) => {
	const { t } = useTranslation();
	const isBusy = useIsGameBusy();
	const [isRestarting, setIsRestarting] = useState(false);

	const restart = () => {
		setIsRestarting(true);
		settingsApi.restartToUpdate().catch(() => setIsRestarting(false));
	}

	return (
		<PopupWidget
			title={t("update.title")}
			text={t("update.text", { version })}
			actions={
				<>
					<Link
						to={ROUTES.news}
						className={styles["title-window__news"]}
						onClick={onClose}
					>
						{t("update.news")}
					</Link>
					<ButtonWidget
						text={t("update.later")}
						variant="secondary"
						onPress={onClose}
					/>
					<ButtonWidget
						text={t("update.restart")}
						variant="primary"
						disabledReason={isBusy ? t("settings.folder.clear.busy") : undefined}
						isLoading={isRestarting}
						onPress={restart}
					/>
				</>
			}
			onClose={onClose}
		/>
	);
}

UpdatePopup.displayName = "TitleWindow.UpdatePopup";