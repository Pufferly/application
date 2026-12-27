import { useTranslation } from "react-i18next";
import styles from "@/renderer/main_window/layout/settings-panel/settings-panel.module.scss";
import { SettingsPanel } from "@/renderer/main_window/layout/settings-panel/settings-panel.parts";
import { ButtonWidget } from "@/shared/widget";

export const FolderSection = ({ folder }: { folder: string }) => {
	const { t } = useTranslation();
	const title = t("settings.folder.title");

	return (
		<SettingsPanel.Section
			title={title}
			text={t("settings.folder.text")}
		>
			<div className={styles["settings-panel__line"]}>
				<input
					readOnly
					value={folder}
					aria-label={title}
					className={styles["settings-panel__path"]}
				/>
				<ButtonWidget
					variant="secondary"
					size="medium"
					borderRadius="12px"
					text={t("settings.folder.change")}
					disabledReason={t("auth.soon")}
				/>
			</div>
			<ButtonWidget
				variant="secondary"
				size="medium"
				borderRadius="12px"
				text={t("settings.folder.clear-cache")}
				isWide
				disabledReason={t("auth.soon")}
			/>
		</SettingsPanel.Section>
	);
}

FolderSection.displayName = "FolderSection";