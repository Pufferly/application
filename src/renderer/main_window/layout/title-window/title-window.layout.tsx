import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import { ComponentType } from "react";
import { useTranslation } from "react-i18next";
import { windowApi } from "@/api/window.api";
import { CloseIcon, MaximizeIcon, MinimizeIcon, RestoreIcon } from "@/assets/icons/custom";
import { ArrowLeft2Icon, SettingIcon, UsersIcon } from "@/assets/icons/iconly/bold";
import { fadeRiseAnimated } from "@/renderer/main_window/animated/fade-rise.animated";
import { titleBackAnimated } from "@/renderer/main_window/animated/title-back.animated";
import { SETTINGS_SHORTCUT } from "@/renderer/main_window/constants/shortcut.constant";
import { useAccount } from "@/renderer/main_window/context/account.context";
import { useFriends } from "@/renderer/main_window/hooks/friends.use";
import { useOfflineReason } from "@/renderer/main_window/hooks/offline-reason.use";
import { useServiceStatus } from "@/renderer/main_window/hooks/service-status.use";
import { useMaximized } from "@/renderer/main_window/hooks/title-window/maximized.use";
import { useTitleBack } from "@/renderer/main_window/hooks/title-window/title-back.use";
import { useTitlePanels } from "@/renderer/main_window/hooks/title-window/title-panels.use";
import { ServiceStatus } from "@/renderer/main_window/interfaces/live.interface";
import { FriendsPanelLayout } from "@/renderer/main_window/layout/friends-panel/friends-panel.layout";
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
	shortcut?: string;
	isOpen?: boolean;
	isMarked?: boolean;
	disabledReason?: string;
	onPress: () => void;
}

const Action = ({ icon: Icon, label, shortcut, isOpen, isMarked = false, disabledReason, onPress }: ActionProps) => (
	<TooltipWidget
		text={disabledReason ?? label}
		shortcut={shortcut}
	>
		<button
			type="button"
			aria-label={label}
			aria-haspopup={isOpen === undefined ? undefined : "dialog"}
			aria-expanded={isOpen}
			aria-disabled={disabledReason !== undefined}
			className={clsx(
				styles["title-window__action"],
				{
					[styles["title-window__action--open"]]: isOpen,
					[styles["title-window__action--disabled"]]: disabledReason !== undefined
				}
			)}
			onClick={disabledReason === undefined ? onPress : undefined}
		>
			<Icon size={18} />
			{isMarked && <span className={styles["title-window__action-mark"]} />}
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
	const { opened, toggle, close } = useTitlePanels(isSignedIn);
	const goBack = useTitleBack(isSignedIn, opened !== null);
	const offlineReason = useOfflineReason();
	const friends = useFriends();
	const requests = friends.lists?.incoming.length ?? 0;
	const online = friends.lists?.friends.filter(({ isOnline }) => isOnline).length ?? 0;
	const friendsLabel = online > 0 ? t("friends.title-online", { number: online }) : t("friends.title");

	return (
		<>
			<header
				className={styles["title-window"]}
				data-tauri-drag-region="deep"
				onContextMenu={() => void windowApi.showMenu()}
			>
				<AnimatePresence initial={false}>
					{goBack && (
						<motion.div
							variants={titleBackAnimated}
							initial="initial"
							animate="animate"
							exit="exit"
							className={styles["title-window__back"]}
						>
							<Action
								icon={ArrowLeft2Icon}
								label={t("title-window.back")}
								shortcut="Esc"
								onPress={goBack}
							/>
						</motion.div>
					)}
				</AnimatePresence>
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
							icon={UsersIcon}
							label={requests > 0 ? t("friends.title-requests", { number: requests }) : friendsLabel}
							isOpen={opened === "friends"}
							isMarked={requests > 0}
							disabledReason={opened === "friends" ? undefined : offlineReason}
							onPress={() => toggle("friends")}
						/>
						<Action
							icon={SettingIcon}
							label={t("settings.title")}
							shortcut={SETTINGS_SHORTCUT}
							isOpen={opened === "settings"}
							onPress={() => toggle("settings")}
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
			<FriendsPanelLayout
				isOpen={opened === "friends"}
				state={friends}
				onClose={close}
			/>
			<SettingsPanelLayout
				isOpen={opened === "settings"}
				friends={friends}
				onClose={close}
			/>
		</>
	);
}

TitleWindowLayout.displayName = "TitleWindowLayout";