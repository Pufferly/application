import clsx from "clsx";
import { ComponentType } from "react";
import { useTranslation } from "react-i18next";
import { version } from "../../../package.json";
import { windowApi } from "@/api/window.api";
import { useMaximized } from "@/layouts/title-bar/maximized.use";
import styles from "@/layouts/title-bar/title-bar.module.scss";
import { CloseIcon, MaximizeIcon, MinimizeIcon, RestoreIcon } from "@/shared/icons";
import { LogoMarkWidget } from "@/shared/logo-mark/logo-mark.widget";
import { WholePixelText } from "@/shared/whole-pixel-text/whole-pixel-text.widget";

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
			styles["title-bar__control"],
			{
				[styles["title-bar__control--close"]]: isClose
			}
		)}
		onClick={() => void onPress()}
	>
		<Icon size={size} />
	</button>
);

Control.displayName = "TitleBar.Control";

export const TitleBarLayout = () => {
	const { t } = useTranslation();
	const isMaximized = useMaximized();

	return (
		<header
			className={styles["title-bar"]}
			data-tauri-drag-region="deep"
		>
			<div className={styles["title-bar__brand"]}>
				<LogoMarkWidget size={20} />
				<span className={styles["title-bar__name"]}>
					<WholePixelText>Pufferly</WholePixelText>
				</span>
				<span className={styles["title-bar__version"]}>{`v${version}`}</span>
			</div>
			<div
				role="group"
				aria-label={t("title-bar.label")}
				className={styles["title-bar__controls"]}
			>
				<Control
					icon={MinimizeIcon}
					size={14}
					label={t("title-bar.minimize")}
					onPress={windowApi.minimize}
				/>
				<Control
					icon={isMaximized ? RestoreIcon : MaximizeIcon}
					size={isMaximized ? 12 : 13}
					label={t(isMaximized ? "title-bar.restore" : "title-bar.maximize")}
					onPress={windowApi.toggleMaximize}
				/>
				<Control
					icon={CloseIcon}
					size={15}
					label={t("title-bar.close")}
					isClose
					onPress={windowApi.close}
				/>
			</div>
		</header>
	);
}

TitleBarLayout.displayName = "TitleBarLayout";