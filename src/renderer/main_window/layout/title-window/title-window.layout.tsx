import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import { ComponentType } from "react";
import { useTranslation } from "react-i18next";
import { windowApi } from "@/api/window.api";
import { CloseIcon, MaximizeIcon, MinimizeIcon, RestoreIcon } from "@/assets/icons/custom";
import { SettingIcon } from "@/assets/icons/iconly/bold";
import { fadeRiseAnimated } from "@/renderer/main_window/animated/fade-rise.animated";
import { SETTINGS_SHORTCUT } from "@/renderer/main_window/constants/shortcut.constant";
import { useAccount } from "@/renderer/main_window/context/account.context";
import { useServiceStatus } from "@/renderer/main_window/hooks/service-status.use";
import { useMaximized } from "@/renderer/main_window/hooks/title-window/maximized.use";
import { useSettingsPanel } from "@/renderer/main_window/hooks/title-window/settings-panel.use";
import { ServiceStatus } from "@/renderer/main_window/interfaces/live.interface";
import { SettingsPanelLayout } from "@/renderer/main_window/layout/settings-panel/settings-panel.layout";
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

interface ActionProps {
	icon: ComponentType<{ size?: number }>;
	label: string;
	shortcut: string;
	isOpen: boolean;
	onPress: () => void;
}

const Action = ({ icon: Icon, label, shortcut, isOpen, onPress }: ActionProps) => (
	<TooltipWidget
		text={label}
		shortcut={shortcut}
	>
		<button
			type="button"
			aria-label={label}
			aria-haspopup="dialog"
			aria-expanded={isOpen}
			className={clsx(
				styles["title-window__action"],
				{
					[styles["title-window__action--open"]]: isOpen
				}
			)}
			onClick={onPress}
		>
			<Icon size={18} />
		</button>
	</TooltipWidget>
);

Action.displayName = "TitleWindow.Action";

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
	const isSignedIn = useAccount().profile !== null;
	const settings = useSettingsPanel(isSignedIn);

	return (
		<>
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
				{isSignedIn && (
					<div className={styles["title-window__actions"]}>
						<Action
							icon={SettingIcon}
							label={t("settings.title")}
							shortcut={SETTINGS_SHORTCUT}
							isOpen={settings.isOpen}
							onPress={settings.toggle}
						/>
					</div>
				)}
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
			<SettingsPanelLayout
				isOpen={settings.isOpen}
				onClose={settings.close}
			/>
		</>
	);
}

TitleWindowLayout.displayName = "TitleWindowLayout";