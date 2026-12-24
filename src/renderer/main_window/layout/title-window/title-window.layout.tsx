import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import { ComponentType } from "react";
import { useTranslation } from "react-i18next";
import { windowApi } from "@/api/window.api";
import { CloseIcon, MaximizeIcon, MinimizeIcon, RestoreIcon } from "@/assets/icons/custom";
import { fadeRiseAnimated } from "@/renderer/main_window/animated/fade-rise.animated";
import { useServiceStatus } from "@/renderer/main_window/hooks/service-status.use";
import { useMaximized } from "@/renderer/main_window/hooks/title-window/maximized.use";
import { ServiceStatus } from "@/renderer/main_window/interfaces/live.interface";
import styles from "@/renderer/main_window/layout/title-window/title-window.module.scss";
import { HolidayMarkWidget } from "@/renderer/main_window/widget/holiday-logo/holiday-logo.widget";
import { VERSION } from "@/shared/constants/version.constant";
import { TooltipWidget, WholePixelText } from "@/shared/widget";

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

const Badge = ({ status }: { status: ServiceStatus }) => {
	const { t } = useTranslation();

	return (
		<TooltipWidget text={t(`title-window.badge.${status}.hint`)}>
			<span className={styles["title-window__badge"]}>
				<span
					className={clsx(
						styles["title-window__badge-dot"],
						{
							[styles["title-window__badge-dot--maintenance"]]: status === "maintenance"
						}
					)}
				/>
				<WholePixelText>{t(`title-window.badge.${status}.label`)}</WholePixelText>
			</span>
		</TooltipWidget>
	);
}

Badge.displayName = "TitleWindow.Badge";

export const TitleWindowLayout = () => {
	const { t } = useTranslation();
	const isMaximized = useMaximized();
	const status = useServiceStatus();

	return (
		<header
			className={styles["title-window"]}
			data-tauri-drag-region="deep"
			onContextMenu={() => void windowApi.showMenu()}
		>
			<div className={styles["title-window__brand"]}>
				<HolidayMarkWidget size={20} />
				<span className={styles["title-window__name"]}>
					<WholePixelText>Pufferly</WholePixelText>
				</span>
				<span className={styles["title-window__version"]}>
					<WholePixelText>{VERSION}</WholePixelText>
				</span>
				<AnimatePresence initial={false}>
					{status && (
						<motion.span
							variants={fadeRiseAnimated}
							initial="initial"
							animate="animate"
							exit="exit"
							className={styles["title-window__badge-place"]}
						>
							<Badge status={status} />
						</motion.span>
					)}
				</AnimatePresence>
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