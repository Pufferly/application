import { useTranslation } from "react-i18next";
import { USUAL_WINDOW } from "@/renderer/main_window/constants/settings.constant";
import { useWindowSide, WindowSide } from "@/renderer/main_window/hooks/window-side.use";
import styles from "@/renderer/main_window/layout/settings-panel/settings-panel.module.scss";
import { SettingsPanel, SettingsSectionProps } from "@/renderer/main_window/layout/settings-panel/settings-panel.parts";
import { ButtonWidget, CheckboxWidget, InputFloatingWidget } from "@/shared/widget";

interface SideFieldProps extends SettingsSectionProps {
	side: WindowSide;
	label: string;
}

const SideField = ({ side, label, settings, onChange }: SideFieldProps) => {
	const { text, write, finish } = useWindowSide(side, settings[side], value => onChange({ [side]: value }));

	return (
		<InputFloatingWidget
			name={side}
			label={label}
			value={text}
			maxLength={4}
			isDisabled={settings.isFullscreen}
			onChange={write}
			onBlur={finish}
		/>
	);
}

SideField.displayName = "WindowSection.SideField";

export const WindowSection = ({ settings, onChange }: SettingsSectionProps) => {
	const { t } = useTranslation();
	const { windowWidth, windowHeight, isFullscreen } = settings;
	const isUsual = windowWidth === USUAL_WINDOW.windowWidth && windowHeight === USUAL_WINDOW.windowHeight && !isFullscreen;

	return (
		<SettingsPanel.Section
			title={t("settings.window.title")}
			text={t("settings.window.text")}
		>
			<CheckboxWidget
				isChecked={isFullscreen}
				onChange={checked => onChange({ isFullscreen: checked })}
			>
				{t("settings.window.fullscreen")}
			</CheckboxWidget>
			<div className={styles["settings-panel__size"]}>
				<SideField
					side="windowWidth"
					label={t("settings.window.width")}
					settings={settings}
					onChange={onChange}
				/>
				<span className={styles["settings-panel__times"]}>×</span>
				<SideField
					side="windowHeight"
					label={t("settings.window.height")}
					settings={settings}
					onChange={onChange}
				/>
			</div>
			<ButtonWidget
				variant="secondary"
				size="medium"
				borderRadius="12px"
				text={t("settings.window.reset")}
				isWide
				isDisabled={isUsual}
				onPress={() => onChange(USUAL_WINDOW)}
			/>
		</SettingsPanel.Section>
	);
}

WindowSection.displayName = "WindowSection";