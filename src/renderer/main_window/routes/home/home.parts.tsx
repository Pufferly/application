import clsx from "clsx";
import { ComponentType, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { DiscordIcon, TelegramIcon } from "@/assets/icons/brand";
import { ArrowUpRightIcon, MegaphoneIcon } from "@/assets/icons/custom";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { SOCIAL_LINKS } from "@/renderer/main_window/constants/social-links.constant";
import { useLive } from "@/renderer/main_window/context/live.context";
import { useLatestUpdate } from "@/renderer/main_window/hooks/latest-update.use";
import { useOfflineReason } from "@/renderer/main_window/hooks/offline-reason.use";
import { NewsRouteState } from "@/renderer/main_window/interfaces/news.interface";
import styles from "@/renderer/main_window/routes/home/home.module.scss";
import { TooltipWidget, WholePixelText } from "@/shared/widget";

interface PromoProps {
	icon: ComponentType<{ size?: number }>;
	tone: "accent" | "discord" | "telegram";
	title: string;
	text: ReactNode;
	button: string;
	href?: string;
	newsSlug?: string;
	disabledReason?: string;
}

const Promo = ({ icon: Icon, tone, title, text, button, href, newsSlug, disabledReason }: PromoProps) => {
	const label = (
		<>
			<WholePixelText>{button}</WholePixelText>
			<ArrowUpRightIcon size={16} />
		</>
	);

	return (
		<div
			className={clsx(
				styles["home__promo"],
				styles[`home__promo--${tone}`]
			)}
		>
			<span className={styles["home__promo-mark"]}>
				<Icon size={180} />
			</span>
			<span className={styles["home__promo-icon"]}>
				<Icon size={28} />
			</span>
			<h2 className={styles["home__promo-title"]}>{title}</h2>
			<div className={styles["home__promo-text"]}>{text}</div>
			<div className={styles["home__promo-action"]}>
				{disabledReason === undefined && newsSlug !== undefined && (
					<Link
						to={ROUTES.news}
						state={{ slug: newsSlug } satisfies NewsRouteState}
						className={styles["home__promo-button"]}
					>
						{label}
					</Link>
				)}
				{disabledReason === undefined && newsSlug === undefined && (
					<a
						href={href}
						target="_blank"
						rel="noreferrer"
						className={styles["home__promo-button"]}
					>
						{label}
					</a>
				)}
				{disabledReason !== undefined && (
					<TooltipWidget text={disabledReason}>
						<button
							type="button"
							aria-disabled
							className={styles["home__promo-button"]}
						>
							{label}
						</button>
					</TooltipWidget>
				)}
			</div>
		</div>
	);
}

Promo.displayName = "Home.Promo";

const WhatsNew = () => {
	const { t } = useTranslation();
	const offlineReason = useOfflineReason();
	const { news, state } = useLatestUpdate();
	const noNewsReason = { loading: t("home.whats-new.loading"), ready: t("home.whats-new.empty"), failed: t("home.no-server") }[state];
	const disabledReason = offlineReason ?? (news ? undefined : noNewsReason);

	return (
		<Promo
			icon={MegaphoneIcon}
			tone="accent"
			title={news?.version ? t("home.whats-new.version", { version: news.version }) : t("home.whats-new.title")}
			text={state === "loading" ? <span className={styles["home__skeleton"]} /> : news?.summary ?? t("home.whats-new.text")}
			button={t("home.whats-new.read")}
			newsSlug={news?.slug}
			disabledReason={disabledReason}
		/>
	);
}

WhatsNew.displayName = "Home.WhatsNew";

const SOCIAL_ICONS = { discord: DiscordIcon, telegram: TelegramIcon }

const Social = ({ name }: { name: "discord" | "telegram" }) => {
	const { t } = useTranslation();
	const { status } = useLive();
	const link = SOCIAL_LINKS[name];
	const offlineReason = status === "no-connection" ? t("home.no-connection") : undefined;

	return (
		<Promo
			icon={SOCIAL_ICONS[name]}
			tone={name}
			title={t(`home.${name}.title`)}
			text={t(`home.${name}.text`)}
			button={t(`home.${name}.join`)}
			href={link ?? undefined}
			disabledReason={link ? offlineReason : t("auth.soon")}
		/>
	);
}

Social.displayName = "Home.Social";

const Links = () => (
	<div className={styles["home__promos"]}>
		<WhatsNew />
		<Social name="discord" />
		<Social name="telegram" />
	</div>
);

Links.displayName = "Home.Links";

export const Home = { Promo, WhatsNew, Social, Links }