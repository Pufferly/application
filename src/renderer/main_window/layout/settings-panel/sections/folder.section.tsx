import { AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";
import { DeleteIcon } from "@/assets/icons/iconly/bulk";
import { useCacheClear } from "@/renderer/main_window/hooks/cache-clear.use";
import styles from "@/renderer/main_window/layout/settings-panel/settings-panel.module.scss";
import { SettingsPanel } from "@/renderer/main_window/layout/settings-panel/settings-panel.parts";
import { PopupWidget } from "@/renderer/main_window/widget/popup/popup.widget";
import { sizeText } from "@/shared/utils/size-text.util";
import { ButtonWidget } from "@/shared/widget";

const ClearCachePopup = ({ clearing, size }: { clearing: ReturnType<typeof useCacheClear>; size: string }) => {
	const { t } = useTranslation();
	const { isBusy, isClearing, problem, close, clear } = clearing;

	return (
		<PopupWidget
			title={t("settings.folder.clear.title")}
			text={problem ? t(`settings.folder.clear.${problem === "game-running" ? "busy" : "failed"}`) : t("settings.folder.clear.text", { size })}
			actions={
				<>
					<ButtonWidget
						text={t("settings.folder.clear.cancel")}
						variant="secondary"
						isDisabled={isClearing}
						onPress={close}
					/>
					<ButtonWidget
						text={t("settings.folder.clear.agree")}
						variant="danger"
						icon={DeleteIcon}
						disabledReason={isBusy ? t("settings.folder.clear.busy") : undefined}
						isLoading={isClearing}
						onPress={() => void clear()}
					/>
				</>
			}
			onClose={close}
		/>
	);
}

ClearCachePopup.displayName = "ClearCachePopup";

export const FolderSection = ({ folder }: { folder: string }) => {
	const { t, i18n } = useTranslation();
	const clearing = useCacheClear();
	const { size, isBusy, isAsking, ask } = clearing;
	const title = t("settings.folder.title");
	const cacheSize = size === null ? "" : sizeText(size, i18n.language);

	const reasonOf = () => {
		if (isBusy) return t("settings.folder.clear.busy");
		return size === 0 ? t("settings.folder.clear.empty") : undefined;
	}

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
					text={t("settings.folder.change")}
					disabledReason={t("auth.soon")}
				/>
			</div>
			<div className={styles["settings-panel__row"]}>
				<span className={styles["settings-panel__texts"]}>
					{t("settings.folder.cache")}
					<span className={styles["settings-panel__text"]}>{cacheSize || t("settings.folder.counting")}</span>
				</span>
				<ButtonWidget
					variant="secondary"
					text={t("settings.folder.clear-cache")}
					icon={DeleteIcon}
					isDisabled={size === null}
					disabledReason={reasonOf()}
					onPress={ask}
				/>
			</div>
			<AnimatePresence>
				{isAsking && (
					<ClearCachePopup
						clearing={clearing}
						size={cacheSize}
					/>
				)}
			</AnimatePresence>
		</SettingsPanel.Section>
	);
}

FolderSection.displayName = "FolderSection";