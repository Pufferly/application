import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useOfflineReason } from "@/renderer/main_window/hooks/offline-reason.use";
import { FriendsState } from "@/renderer/main_window/interfaces/friends.interface";
import styles from "@/renderer/main_window/layout/settings-panel/settings-panel.module.scss";
import { SettingsPanel } from "@/renderer/main_window/layout/settings-panel/settings-panel.parts";
import { friendsErrorText } from "@/renderer/main_window/utils/friends.util";
import { FieldErrorWidget, ToggleSwitchWidget } from "@/shared/widget";

export const FriendsSection = ({ state: { lists, setHidden } }: { state: FriendsState }) => {
	const { t, i18n } = useTranslation();
	const offlineReason = useOfflineReason();
	const [error, setError] = useState<string | null>(null);
	const label = t("settings.friends.hidden");

	const change = (isHidden: boolean) => {
		setError(null);
		setHidden(isHidden).catch(problem => setError(friendsErrorText(t, i18n.language, problem)));
	}

	return (
		<SettingsPanel.Section
			title={t("friends.title")}
			text={t("settings.friends.text")}
		>
			<div>
				<div className={styles["settings-panel__row"]}>
					{label}
					<ToggleSwitchWidget
						label={label}
						isChecked={lists?.isHidden ?? false}
						disabledReason={offlineReason ?? (lists ? undefined : t("settings.friends.unknown"))}
						onChange={change}
					/>
				</div>
				<FieldErrorWidget
					id="friends-hidden-error"
					text={error}
				/>
			</div>
		</SettingsPanel.Section>
	);
}

FriendsSection.displayName = "FriendsSection";