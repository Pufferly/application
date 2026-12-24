import { useTranslation } from "react-i18next";
import { bootstrapApi } from "@/api/bootstrap.api";
import { windowApi } from "@/api/window.api";
import { DangerIcon } from "@/assets/icons/iconly/bold";
import styles from "@/renderer/bootstrap_window/app.module.scss";
import { useBootstrapStages } from "@/renderer/bootstrap_window/hooks/bootstrap-stages.use";
import { isUpdating, megabytesOf } from "@/renderer/bootstrap_window/utils/bootstrap.util";
import { VERSION } from "@/shared/constants/version.constant";
import { readHolidayPicture } from "@/shared/utils/holiday.util";
import { ButtonWidget, LinearProgressWidget, TitleWidget } from "@/shared/widget";

export const BootstrapWindow = () => {
	const { t } = useTranslation();
	const { stage, progress, download, error } = useBootstrapStages();

	return (
		<main
			className={styles["bootstrap-window"]}
			data-tauri-drag-region="deep"
			onContextMenu={() => void windowApi.showMenu()}
		>
			<TitleWidget picture={readHolidayPicture("logo")} />
			{error ? (
				<div
					key={error}
					className={styles["bootstrap-window__footer"]}
				>
					<p
						role="alert"
						className={styles["bootstrap-window__error"]}
					>
						<DangerIcon size={14} />
						{t(`bootstrap.errors.${error}`)}
					</p>
					<div className={styles["bootstrap-window__actions"]}>
						<ButtonWidget
							text={t("bootstrap.offline")}
							variant="secondary"
							isWide
							onPress={() => void bootstrapApi.openOffline()}
						/>
						<ButtonWidget
							text={t("bootstrap.retry")}
							variant="primary"
							isWide
							onPress={() => void bootstrapApi.retry()}
						/>
					</div>
				</div>
			) : (
				<div className={styles["bootstrap-window__footer"]}>
					<LinearProgressWidget
						key={isUpdating(stage) ? "update" : "launch"}
						value={progress}
						max={100}
						label={t("bootstrap.label")}
					/>
					<p
						key={stage}
						className={styles["bootstrap-window__status"]}
					>
						{download ? t("bootstrap.downloaded", megabytesOf(download)) : t(`bootstrap.stages.${stage}`)}
					</p>
				</div>
			)}
			<span className={styles["bootstrap-window__version"]}>{VERSION}</span>
		</main>
	);
}

BootstrapWindow.displayName = "BootstrapWindow";