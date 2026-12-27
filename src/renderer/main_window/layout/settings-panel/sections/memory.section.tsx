import { useTranslation } from "react-i18next";
import { MB_PER_GB, RAM_RANGE } from "@/renderer/main_window/constants/settings.constant";
import styles from "@/renderer/main_window/layout/settings-panel/settings-panel.module.scss";
import { SettingsPanel, SettingsSectionProps } from "@/renderer/main_window/layout/settings-panel/settings-panel.parts";
import { CheckboxWidget, RangeSliderWidget } from "@/shared/widget";

interface MemorySectionProps extends SettingsSectionProps {
	mostRamMb: number;
}

export const MemorySection = ({ settings, mostRamMb, onChange }: MemorySectionProps) => {
	const { t, i18n } = useTranslation();
	const amount = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 2 }).format(settings.ramMb / MB_PER_GB);
	const value = t("settings.memory.value", { amount });

	return (
		<SettingsPanel.Section
			title={t("settings.memory.title")}
			text={t("settings.memory.text")}
			hint={t("settings.memory.hint")}
		>
			<CheckboxWidget
				isChecked={settings.isRamAuto}
				onChange={isRamAuto => onChange({ isRamAuto })}
			>
				{t("settings.memory.auto")}
			</CheckboxWidget>
			<div className={styles["settings-panel__line"]}>
				<RangeSliderWidget
					label={t("settings.memory.title")}
					value={settings.ramMb}
					valueText={value}
					min={RAM_RANGE.min}
					max={mostRamMb}
					step={RAM_RANGE.step}
					isDisabled={settings.isRamAuto}
					onChange={ramMb => onChange({ ramMb })}
				/>
				<span className={styles["settings-panel__amount"]}>{value}</span>
			</div>
		</SettingsPanel.Section>
	);
}

MemorySection.displayName = "MemorySection";