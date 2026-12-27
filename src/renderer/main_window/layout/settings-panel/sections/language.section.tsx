import { useTranslation } from "react-i18next";
import { SettingsPanel } from "@/renderer/main_window/layout/settings-panel/settings-panel.parts";
import { LanguageSelectWidget } from "@/renderer/main_window/widget/language-select/language-select.widget";

export const LanguageSection = () => {
	const { t } = useTranslation();

	return (
		<SettingsPanel.Section
			title={t("language.label")}
			text={t("settings.language.text")}
			isInline
		>
			<LanguageSelectWidget variant="named" />
		</SettingsPanel.Section>
	);
}

LanguageSection.displayName = "LanguageSection";