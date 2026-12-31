import { useTranslation } from "react-i18next";
import styles from "@/renderer/setup_window/app.module.scss";
import { STAGE_OF } from "@/renderer/setup_window/constants/setup.constant";
import { useInstall } from "@/renderer/setup_window/hooks/install.use";
import { useUninstall } from "@/renderer/setup_window/hooks/uninstall.use";
import { Install } from "@/renderer/setup_window/install.parts";
import { Setup as SetupInfo } from "@/renderer/setup_window/interfaces/setup.interface";
import { Setup } from "@/renderer/setup_window/setup.parts";
import { Uninstall } from "@/renderer/setup_window/uninstall.parts";
import { sizeText } from "@/renderer/setup_window/utils/setup.util";

const INSTALL_SCREENS = {
	welcome: Install.Welcome,
	found: Install.Found,
	folder: Install.Folder,
	progress: Install.Progress,
	failed: Install.Failed,
	done: Install.Done
}

const UNINSTALL_SCREENS = {
	question: Uninstall.Question,
	open: Uninstall.Open,
	progress: Uninstall.Progress,
	failed: Uninstall.Failed,
	done: Uninstall.Done
}

interface SetupWindowProps {
	setup: SetupInfo;
}

const InstallWindow = ({ setup }: SetupWindowProps) => {
	const { t, i18n } = useTranslation();
	const install = useInstall(setup);
	const Screen = INSTALL_SCREENS[install.screen];

	return (
		<main className={styles["setup"]}>
			<Setup.Rail
				stage={STAGE_OF[install.screen]}
				text={t("setup.version", { version: setup.version, size: sizeText(setup.size, i18n.language) })}
			/>
			<div className={styles["setup__body"]}>
				<Setup.Header
					text={t("setup.install.name")}
					isBusy={install.screen === "progress"}
				/>
				<Screen
					key={install.screen}
					setup={setup}
					install={install}
				/>
			</div>
		</main>
	);
}

InstallWindow.displayName = "InstallWindow";

const UninstallWindow = ({ setup }: SetupWindowProps) => {
	const { t } = useTranslation();
	const uninstall = useUninstall();
	const Screen = UNINSTALL_SCREENS[uninstall.screen];

	return (
		<main className={styles["setup"]}>
			<div className={styles["setup__body"]}>
				<Setup.Header
					text={t("setup.uninstall.name")}
					isBusy={uninstall.screen === "progress"}
				/>
				<Screen
					key={uninstall.screen}
					setup={setup}
					uninstall={uninstall}
				/>
			</div>
		</main>
	);
}

UninstallWindow.displayName = "UninstallWindow";

export const SetupWindow = ({ setup }: SetupWindowProps) => (
	setup.task === "install" ? <InstallWindow setup={setup} /> : <UninstallWindow setup={setup} />
);

SetupWindow.displayName = "SetupWindow";