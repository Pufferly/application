import { useTranslation } from "react-i18next";
import { SettingIcon } from "@/assets/icons/iconly/bold";
import { useSettings } from "@/renderer/main_window/context/settings.context";
import { BehaviorSection } from "@/renderer/main_window/layout/settings-panel/sections/behavior.section";
import { FolderSection } from "@/renderer/main_window/layout/settings-panel/sections/folder.section";
import { LanguageSection } from "@/renderer/main_window/layout/settings-panel/sections/language.section";
import { MemorySection } from "@/renderer/main_window/layout/settings-panel/sections/memory.section";
import { WindowSection } from "@/renderer/main_window/layout/settings-panel/sections/window.section";
import { SlideInPanelWidget } from "@/renderer/main_window/widget/slide-in-panel/slide-in-panel.widget";

interface SettingsPanelLayoutProps {
	isOpen: boolean;
	onClose: () => void;
}

export const SettingsPanelLayout = ({ isOpen, onClose }: SettingsPanelLayoutProps) => {
	const { t } = useTranslation();
	const { info, change } = useSettings();

	return (
		<SlideInPanelWidget
			isOpen={isOpen}
			title={t("settings.title")}
			icon={SettingIcon}
			onClose={onClose}
		>
			{info && (
				<>
					<MemorySection
						settings={info.settings}
						mostRamMb={info.mostRamMb}
						onChange={change}
					/>
					<WindowSection
						settings={info.settings}
						onChange={change}
					/>
					<FolderSection folder={info.gameFolder} />
					<BehaviorSection
						settings={info.settings}
						onChange={change}
					/>
				</>
			)}
			<LanguageSection />
		</SlideInPanelWidget>
	);
}

SettingsPanelLayout.displayName = "SettingsPanelLayout";