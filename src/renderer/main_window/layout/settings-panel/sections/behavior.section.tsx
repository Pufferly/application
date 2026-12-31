import { useTranslation } from "react-i18next";
import { AfterLaunch } from "@/renderer/main_window/interfaces/settings.interface";
import styles from "@/renderer/main_window/layout/settings-panel/settings-panel.module.scss";
import { SettingsPanel, SettingsSectionProps } from "@/renderer/main_window/layout/settings-panel/settings-panel.parts";
import { SegmentedControlWidget, ToggleSwitchWidget } from "@/shared/widget";

const AFTER_LAUNCH: AfterLaunch[] = ["minimize", "close", "nothing"];

export const BehaviorSection = ({ settings, onChange }: SettingsSectionProps) => {
	const { t } = useTranslation();
	const discordLabel = t("settings.behavior.discord-status");
	const launchLabel = t("settings.behavior.after-launch");

	return (
		<SettingsPanel.Section
			title={t("settings.behavior.title")}
			text={t("settings.behavior.text")}
		>
			<div className={styles["settings-panel__row"]}>
				{discordLabel}
				<ToggleSwitchWidget
					label={discordLabel}
					isChecked={settings.isDiscordStatusEnabled}
					onChange={isDiscordStatusEnabled => onChange({ isDiscordStatusEnabled })}
				/>
			</div>
			<div className={styles["settings-panel__field"]}>
				{launchLabel}
				<SegmentedControlWidget
					label={launchLabel}
					options={AFTER_LAUNCH.map(value => ({ value, label: t(`settings.behavior.${value}`) }))}
					value={settings.afterLaunch}
					onChange={afterLaunch => onChange({ afterLaunch })}
				/>
			</div>
		</SettingsPanel.Section>
	);
}

BehaviorSection.displayName = "BehaviorSection";