import clsx from "clsx";
import { ComponentType } from "react";
import { useTranslation } from "react-i18next";
import { windowApi } from "@/api/window.api";
import { CloseIcon, MaximizeIcon, MinimizeIcon, RestoreIcon } from "@/assets/icons/custom";
import { useMaximized } from "@/renderer/main_window/hooks/title-window/maximized.use";
import styles from "@/renderer/main_window/layout/title-window/title-window.module.scss";
import { VERSION } from "@/shared/constants/version.constant";
import { LogoMarkWidget, WholePixelText } from "@/shared/widget";

interface ControlProps {
	icon: ComponentType<{ size?: number }>;
	size: number;
	label: string;
	isClose?: boolean;
	onPress: () => Promise<void>;
}

const Control = ({ icon: Icon, size, label, isClose = false, onPress }: ControlProps) => (
	<button
		type="button"
		tabIndex={-1}
		aria-label={label}
		className={clsx(
			styles["title-window__control"],
			{
				[styles["title-window__control--close"]]: isClose
			}
		)}
		onClick={() => void onPress()}
	>
		<Icon size={size} />
	</button>
);

Control.displayName = "TitleWindow.Control";

export const TitleWindowLayout = () => {
	const { t } = useTranslation();
	const isMaximized = useMaximized();

	return (
		<header
			className={styles["title-window"]}
			data-tauri-drag-region="deep"
			onContextMenu={() => void windowApi.showMenu()}
		>
			<div className={styles["title-window__brand"]}>
				<LogoMarkWidget size={20} />
				<span className={styles["title-window__name"]}>
					<WholePixelText>Pufferly</WholePixelText>
				</span>
				<span className={styles["title-window__version"]}>{VERSION}</span>
			</div>
			<div
				role="group"
				aria-label={t("title-window.label")}
				className={styles["title-window__controls"]}
			>
				<Control
					icon={MinimizeIcon}
					size={14}
					label={t("title-window.minimize")}
					onPress={windowApi.minimize}
				/>
				<Control
					icon={isMaximized ? RestoreIcon : MaximizeIcon}
					size={isMaximized ? 12 : 13}
					label={t(isMaximized ? "title-window.restore" : "title-window.maximize")}
					onPress={windowApi.toggleMaximize}
				/>
				<Control
					icon={CloseIcon}
					size={15}
					label={t("title-window.close")}
					isClose
					onPress={windowApi.close}
				/>
			</div>
		</header>
	);
}

TitleWindowLayout.displayName = "TitleWindowLayout";