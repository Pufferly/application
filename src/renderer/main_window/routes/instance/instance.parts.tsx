import { useTranslation } from "react-i18next";
import { generatePath, useNavigate } from "react-router";
import { DangerIcon } from "@/assets/icons/iconly/bold";
import { ArrowRightCircleIcon, SettingIcon } from "@/assets/icons/iconly/bulk";
import { LOADER_NAMES } from "@/renderer/main_window/constants/loader.constant";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { useGameActivity } from "@/renderer/main_window/context/game.context";
import { useGameLaunch } from "@/renderer/main_window/hooks/game-launch.use";
import { useInstanceCover } from "@/renderer/main_window/hooks/instance-cover.use";
import { GameActivity } from "@/renderer/main_window/interfaces/game.interface";
import { Instance as SavedInstance } from "@/renderer/main_window/interfaces/instance.interface";
import styles from "@/renderer/main_window/routes/instance/instance.module.scss";
import { dayOf, timeOf } from "@/renderer/main_window/utils/calendar.util";
import { playTimeOf } from "@/renderer/main_window/utils/play-time.util";
import { InstanceIconWidget } from "@/renderer/main_window/widget/instance-icon/instance-icon.widget";
import { Locale } from "@/shared/interfaces/localization.interface";
import { ButtonWidget, LinearProgressWidget } from "@/shared/widget";

const TITLE_ICON_SIZE = 56;
const BYTES_PER_MB = 1024 * 1024;

const isGameOpen = (activity: GameActivity | null): boolean => activity?.kind === "running" || activity?.kind === "stopping";

interface InstanceProps {
	instance: SavedInstance;
}

const Backdrop = ({ instance }: InstanceProps) => {
	const { cover, isReady } = useInstanceCover(instance);

	return (
		<div
			aria-hidden
			className={styles["instance__backdrop"]}
			style={{ background: `var(--base-color-loader-${instance.loader}-bg)` }}
		>
			{cover ? (
				<img
					src={cover}
					alt=""
					draggable={false}
					className={styles["instance__picture"]}
				/>
			) : isReady && <span className={styles["instance__letter"]}>{[...instance.name][0]?.toUpperCase()}</span>}
		</div>
	);
}

Backdrop.displayName = "Instance.Backdrop";

const Tags = ({ instance: { loader, loaderVersion, minecraftVersion } }: InstanceProps) => (
	<ul className={styles["instance__tags"]}>
		<li
			className={styles["instance__tag"]}
			style={{ color: `var(--base-color-loader-${loader})` }}
		>
			{[LOADER_NAMES[loader], loaderVersion].filter(Boolean).join(" ")}
		</li>
		<li className={styles["instance__tag"]}>{`Minecraft ${minecraftVersion}`}</li>
	</ul>
);

Tags.displayName = "Instance.Tags";

const Title = ({ instance: { name, icon } }: InstanceProps) => (
	<div className={styles["instance__title-row"]}>
		<InstanceIconWidget
			item={icon}
			size={TITLE_ICON_SIZE}
		/>
		<h1 className={styles["instance__title"]}>{name}</h1>
	</div>
);

Title.displayName = "Instance.Title";

const Stats = ({ instance: { id, lastPlayedAt, playedSeconds } }: InstanceProps) => {
	const { t, i18n } = useTranslation();
	const isPlaying = isGameOpen(useGameActivity(id));
	const locale = i18n.language as Locale;
	const playedAt = lastPlayedAt ? new Date(lastPlayedAt) : null;
	const { kind, ...time } = playTimeOf(playedSeconds);
	const lastPlayed = playedAt && t("instance.last-played", { day: dayOf(playedAt, new Date(), locale), time: timeOf(playedAt, locale) });
	const latest = isPlaying ? t("instance.playing") : lastPlayed;

	return (
		<div className={styles["instance__stats"]}>
			{latest && <span className={styles["instance__played"]}>{t(`instance.played.${kind}`, time)}</span>}
			<span>{latest ?? t("instance.never-played")}</span>
		</div>
	);
}

Stats.displayName = "Instance.Stats";

interface StatusProps {
	activity: GameActivity;
	loader: string;
	onOpenLogs: () => void;
}

const Status = ({ activity, loader, onOpenLogs }: StatusProps) => {
	const { t, i18n } = useTranslation();
	const megabytes = (bytes: number) => new Intl.NumberFormat(i18n.language).format(Math.round(bytes / BYTES_PER_MB));
	const isFailed = activity.kind === "failed";
	const label = isFailed ? t(`instance.failed.${activity.code}`, { loader }) : t(`instance.${activity.kind}`, { loader });
	const size = activity.kind === "downloading" && t("instance.downloaded", { done: megabytes(activity.done), total: megabytes(activity.total) });

	return (
		<div
			role={isFailed ? "alert" : "status"}
			className={styles["instance__status"]}
		>
			<div className={styles["instance__status-row"]}>
				{isFailed && <DangerIcon size={18} />}
				<span className={styles["instance__status-text"]}>{label}</span>
				{size && <span className={styles["instance__size"]}>{size}</span>}
			</div>
			{!isFailed && (
				<LinearProgressWidget
					value={activity.kind === "downloading" ? activity.done : null}
					max={activity.kind === "downloading" ? activity.total : 1}
					label={label}
					valueText={size || undefined}
				/>
			)}
			{isFailed && activity.code === "crashed" && (
				<button
					type="button"
					className={styles["instance__logs"]}
					onClick={onOpenLogs}
				>
					{t("instance.open-logs")}
				</button>
			)}
		</div>
	);
}

Status.displayName = "Instance.Status";

const Actions = ({ instance: { id, loader } }: InstanceProps) => {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const { activity, isIdle, play, stop, openLogs } = useGameLaunch(id);
	const isOpen = isGameOpen(activity);

	return (
		<div className={styles["instance__launch"]}>
			<div className={styles["instance__actions"]}>
				<div className={styles["instance__main-action"]}>
					{isIdle ? (
						<ButtonWidget
							key="play"
							text={t("instance.play")}
							variant="primary"
							size="medium"
							icon={ArrowRightCircleIcon}
							isWide
							onPress={play}
						/>
					) : (
						<ButtonWidget
							key="stop"
							text={t(isOpen ? "instance.stop" : "instance.cancel")}
							variant="danger"
							size="medium"
							isWide
							isLoading={activity?.kind === "stopping"}
							onPress={stop}
						/>
					)}
				</div>
				<div className={styles["instance__side-action"]}>
					<ButtonWidget
						text={t("instance.configure")}
						variant="secondary"
						size="medium"
						icon={SettingIcon}
						onPress={() => void navigate(generatePath(ROUTES.instanceConfigure, { id }))}
					/>
				</div>
			</div>
			{activity && !isOpen && (
				<Status
					activity={activity}
					loader={LOADER_NAMES[loader]}
					onOpenLogs={openLogs}
				/>
			)}
		</div>
	);
}

Actions.displayName = "Instance.Actions";

export const Instance = { Backdrop, Tags, Title, Stats, Status, Actions }