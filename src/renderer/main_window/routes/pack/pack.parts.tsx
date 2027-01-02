import clsx from "clsx";
import { PropsWithChildren, ReactNode, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { generatePath, useNavigate } from "react-router";
import { BoxIcon, DangerIcon } from "@/assets/icons/iconly/bold";
import { ArrowRightCircleIcon, DownloadIcon } from "@/assets/icons/iconly/bulk";
import { LOADER_NAMES } from "@/renderer/main_window/constants/loader.constant";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { usePackProgress } from "@/renderer/main_window/hooks/pack-progress.use";
import { useRequest } from "@/renderer/main_window/hooks/request.use";
import { PackDetails, PackPicture, PackVersion } from "@/renderer/main_window/interfaces/catalog.interface";
import { GameActivity } from "@/renderer/main_window/interfaces/game.interface";
import styles from "@/renderer/main_window/routes/pack/pack.module.scss";
import { dayOf } from "@/renderer/main_window/utils/calendar.util";
import { compactNumberOf, megabytesOf } from "@/renderer/main_window/utils/number.util";
import { packHtmlOf } from "@/renderer/main_window/utils/pack-text.util";
import { gameOf } from "@/renderer/main_window/utils/pack-version.util";
import { EmptyStateWidget } from "@/renderer/main_window/widget/empty-state/empty-state.widget";
import { Locale } from "@/shared/interfaces/localization.interface";
import { ButtonWidget, LinearProgressWidget } from "@/shared/widget";

const VERSIONS_STEP = 20;
const SKELETON_LINES = [0, 1, 2, 3, 4, 5] as const;

type VersionsRequest = ReturnType<typeof useRequest<PackVersion[]>>;

const useDay = () => {
	const { i18n } = useTranslation();
	const locale = i18n.language as Locale;

	return (time: string): string | null => {
		const date = new Date(time);
		return Number.isNaN(date.getTime()) ? null : dayOf(date, new Date(), locale, "short");
	}
}

const Hero = ({ pack, children }: PropsWithChildren<{ pack: PackDetails }>) => {
	const { t, i18n } = useTranslation();
	const [isIconFailed, setIsIconFailed] = useState(false);
	const { title, author, icon, cover, downloads, loaders, minecraftVersion } = pack;

	return (
		<header className={styles["pack__hero"]}>
			{cover && (
				<img
					src={cover}
					alt=""
					crossOrigin="anonymous"
					draggable={false}
					className={styles["pack__cover"]}
				/>
			)}
			<ul className={styles["pack__tags"]}>
				{loaders.map(loader => (
					<li
						key={loader}
						className={styles["pack__tag"]}
						style={{ color: `var(--base-color-loader-${loader})` }}
					>
						{LOADER_NAMES[loader]}
					</li>
				))}
				{minecraftVersion && <li className={styles["pack__tag"]}>{`Minecraft ${minecraftVersion}`}</li>}
			</ul>
			<div className={styles["pack__title-row"]}>
				<span className={styles["pack__icon"]}>
					{icon && !isIconFailed ? (
						<img
							src={icon}
							alt=""
							draggable={false}
							className={styles["pack__picture"]}
							onError={() => setIsIconFailed(true)}
						/>
					) : <BoxIcon size={36} />}
				</span>
				<div className={styles["pack__names"]}>
					<h1 className={styles["pack__title"]}>{title}</h1>
					<p className={styles["pack__stats"]}>
						{author && <span>{author}</span>}
						<span>{t("catalog.downloads", { number: compactNumberOf(downloads, i18n.language) })}</span>
					</p>
				</div>
			</div>
			{children}
		</header>
	);
}

Hero.displayName = "Pack.Hero";

const Status = ({ activity }: { activity: GameActivity }) => {
	const { t, i18n } = useTranslation();
	if (activity.kind === "failed") {
		return (
			<p
				role="alert"
				className={styles["pack__failure"]}
			>
				<DangerIcon size={18} />
				{t(`pack.failed.${activity.code}`)}
			</p>
		);
	}
	const isDownloading = activity.kind === "downloading";
	const label = t(`pack.${activity.kind}`);
	const size = isDownloading && t("instance.downloaded", { done: megabytesOf(activity.done, i18n.language), total: megabytesOf(activity.total, i18n.language) });

	return (
		<div
			role="status"
			className={styles["pack__progress"]}
		>
			<div className={styles["pack__progress-row"]}>
				<span>{label}</span>
				{size && <span className={styles["pack__size"]}>{size}</span>}
			</div>
			<LinearProgressWidget
				value={isDownloading ? activity.done : null}
				max={isDownloading ? activity.total : 1}
				label={label}
				valueText={size || undefined}
			/>
		</div>
	);
}

Status.displayName = "Pack.Status";

interface ActionsProps {
	progress: ReturnType<typeof usePackProgress>;
	versions: VersionsRequest;
	onInstall: () => void;
}

const Actions = ({ progress: { activity, isInstalling, installed, stop }, versions, onInstall }: ActionsProps) => {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const missing = versions.isFailed ? t("pack.versions-failed") : t("pack.no-versions");
	const isFailed = activity?.kind === "failed";

	return (
		<div className={styles["pack__launch"]}>
			{activity && <Status activity={activity} />}
			<div className={styles["pack__actions"]}>
				{isInstalling && (
					<ButtonWidget
						text={t("pack.cancel")}
						variant="secondary"
						size="medium"
						onPress={stop}
					/>
				)}
				{!activity && installed && (
					<ButtonWidget
						text={t("pack.open")}
						variant="primary"
						size="medium"
						endIcon={ArrowRightCircleIcon}
						onPress={() => void navigate(generatePath(ROUTES.instance, { id: installed.id }))}
					/>
				)}
				{(isFailed || !activity && !installed) && (
					<ButtonWidget
						text={t("pack.install")}
						variant="primary"
						size="medium"
						icon={DownloadIcon}
						isLoading={versions.isLoading}
						disabledReason={versions.isLoading || versions.value?.length ? undefined : missing}
						onPress={onInstall}
					/>
				)}
				{isFailed && (
					<ButtonWidget
						text={t("pack.dismiss")}
						variant="secondary"
						size="medium"
						onPress={stop}
					/>
				)}
			</div>
		</div>
	);
}

Actions.displayName = "Pack.Actions";

const Description = ({ text }: { text: string }) => {
	const { t } = useTranslation();
	const html = useMemo(() => packHtmlOf(text), [text]);
	if (!html.trim()) return <p className={styles["pack__empty"]}>{t("pack.no-description")}</p>;

	return (
		<div
			className={styles["pack__description"]}
			dangerouslySetInnerHTML={{ __html: html }}
		/>
	);
}

Description.displayName = "Pack.Description";

interface VersionProps {
	version: PackVersion;
	isLatest: boolean;
	isInstalling: boolean;
	onInstall: () => void;
}

const Version = ({ version, isLatest, isInstalling, onInstall }: VersionProps) => {
	const { t, i18n } = useTranslation();
	const day = useDay();
	const { number, kind, publishedAt, downloads } = version;
	const isDraft = kind === "beta" || kind === "alpha";
	const details = [gameOf(version), day(publishedAt), t("catalog.downloads", { number: compactNumberOf(downloads, i18n.language) })];

	return (
		<li className={styles["pack__version"]}>
			<div className={styles["pack__version-text"]}>
				<div className={styles["pack__version-row"]}>
					<strong className={styles["pack__version-name"]}>{number}</strong>
					{(isLatest || isDraft) && (
						<span
							className={clsx(
								styles["pack__mark"],
								{
									[styles["pack__mark--draft"]]: isDraft
								}
							)}
						>
							{t(isDraft ? `pack.${kind}` : "pack.latest")}
						</span>
					)}
				</div>
				<span className={styles["pack__version-details"]}>{details.filter(Boolean).join(" · ")}</span>
			</div>
			<ButtonWidget
				text={t("pack.install")}
				variant="secondary"
				icon={DownloadIcon}
				disabledReason={isInstalling ? t("pack.busy") : undefined}
				onPress={onInstall}
			/>
		</li>
	);
}

Version.displayName = "Pack.Version";

interface VersionsProps {
	versions: VersionsRequest;
	latestId?: string;
	isInstalling: boolean;
	onInstall: (id: string) => void;
}

const Versions = ({ versions: { value, isLoading, isFailed, retry }, latestId, isInstalling, onInstall }: VersionsProps) => {
	const { t } = useTranslation();
	const [count, setCount] = useState(VERSIONS_STEP);
	if (isLoading) return <Lines />;
	if (isFailed) {
		return (
			<div className={styles["pack__empty"]}>
				<p>{t("pack.versions-failed")}</p>
				<ButtonWidget
					text={t("pack.unavailable.retry")}
					variant="secondary"
					onPress={retry}
				/>
			</div>
		);
	}
	if (!value?.length) return <p className={styles["pack__empty"]}>{t("pack.no-versions")}</p>;

	return (
		<>
			<ul className={styles["pack__versions"]}>
				{value.slice(0, count).map(version => (
					<Version
						key={version.id}
						version={version}
						isLatest={version.id === latestId}
						isInstalling={isInstalling}
						onInstall={() => onInstall(version.id)}
					/>
				))}
			</ul>
			{count < value.length && (
				<ButtonWidget
					text={t("catalog.more")}
					variant="secondary"
					isWide
					onPress={() => setCount(count + VERSIONS_STEP)}
				/>
			)}
		</>
	);
}

Versions.displayName = "Pack.Versions";

const Gallery = ({ pictures }: { pictures: PackPicture[] }) => (
	<ul className={styles["pack__gallery"]}>
		{pictures.map(({ url, fullUrl, title }) => (
			<li key={fullUrl}>
				<a
					href={fullUrl}
					target="_blank"
					rel="noreferrer"
					draggable={false}
					className={styles["pack__shot"]}
				>
					<img
						src={url}
						alt={title ?? ""}
						loading="lazy"
						draggable={false}
						className={styles["pack__picture"]}
					/>
				</a>
				{title && <span className={styles["pack__caption"]}>{title}</span>}
			</li>
		))}
	</ul>
);

Gallery.displayName = "Pack.Gallery";

const Facts = ({ pack: { url, updatedAt, license, loaders, minecraftVersion } }: { pack: PackDetails }) => {
	const { t } = useTranslation();
	const day = useDay();
	const source = (
		<a
			href={url}
			target="_blank"
			rel="noreferrer"
			draggable={false}
			className={styles["pack__link"]}
		>
			Modrinth
		</a>
	);
	const facts: [string, ReactNode][] = [
		[t("pack.facts.loader"), loaders.map(loader => LOADER_NAMES[loader]).join(", ")],
		["Minecraft", minecraftVersion],
		[t("pack.facts.updated"), day(updatedAt)],
		[t("pack.facts.license"), license],
		[t("pack.facts.source"), source]
	];

	return (
		<aside className={styles["pack__facts"]}>
			<h2 className={styles["pack__facts-title"]}>{t("pack.facts.title")}</h2>
			<dl className={styles["pack__facts-list"]}>
				{facts.filter(([, value]) => value).map(([name, value]) => (
					<div
						key={name}
						className={styles["pack__fact"]}
					>
						<dt>{name}</dt>
						<dd>{value}</dd>
					</div>
				))}
			</dl>
		</aside>
	);
}

Facts.displayName = "Pack.Facts";

const Lines = () => (
	<div
		aria-hidden
		className={styles["pack__lines"]}
	>
		{SKELETON_LINES.map(line => (
			<span
				key={line}
				className={styles["pack__line"]}
			/>
		))}
	</div>
);

Lines.displayName = "Pack.Lines";

const Skeleton = () => (
	<>
		<div
			aria-hidden
			className={styles["pack__hero"]}
		/>
		<Lines />
	</>
);

Skeleton.displayName = "Pack.Skeleton";

const Failed = ({ onRetry }: { onRetry: () => void }) => {
	const { t } = useTranslation();
	const navigate = useNavigate();

	return (
		<EmptyStateWidget
			icon={BoxIcon}
			title={t("pack.unavailable.title")}
			text={t("pack.unavailable.text")}
		>
			<div className={styles["pack__actions"]}>
				<ButtonWidget
					text={t("pack.unavailable.retry")}
					variant="primary"
					onPress={onRetry}
				/>
				<ButtonWidget
					text={t("pack.unavailable.catalog")}
					variant="secondary"
					icon={BoxIcon}
					onPress={() => void navigate(ROUTES.catalog)}
				/>
			</div>
		</EmptyStateWidget>
	);
}

Failed.displayName = "Pack.Failed";

export const Pack = { Hero, Actions, Status, Description, Version, Versions, Gallery, Facts, Lines, Skeleton, Failed }