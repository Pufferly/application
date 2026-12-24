import clsx from "clsx";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { ArrowUpRightIcon, MegaphoneIcon } from "@/assets/icons/custom";
import { SettingIcon } from "@/assets/icons/iconly/bold";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { useLive } from "@/renderer/main_window/context/live.context";
import { useUnreadNews } from "@/renderer/main_window/context/unread-news.context";
import { NewsCard as News, NewsRouteState } from "@/renderer/main_window/interfaces/news.interface";
import { shortEndTimeOf } from "@/renderer/main_window/utils/end-time.util";
import { newsDate } from "@/renderer/main_window/utils/news.util";
import { HolidayCapWidget } from "@/renderer/main_window/widget/holiday-cap/holiday-cap.widget";
import styles from "@/renderer/main_window/widget/news-card/news-card.module.scss";
import { Locale } from "@/shared/interfaces/localization.interface";
import { TooltipWidget } from "@/shared/widget";

const Corner = ({ isUnread }: { isUnread: boolean }) => {
	const { t } = useTranslation();

	return (
		<span className={styles["news-card__corner"]}>
			{isUnread && (
				<span
					role="img"
					aria-label={t("news.unread")}
					className={styles["news-card__dot"]}
				/>
			)}
			<span className={styles["news-card__arrow"]}>
				<ArrowUpRightIcon size={16} />
			</span>
		</span>
	);
}

Corner.displayName = "NewsCard.Corner";

const Latest = ({ news: { slug, kind, publishedAt, title, locale } }: { news: News }) => {
	const { t, i18n } = useTranslation();
	const { slugs } = useUnreadNews();

	return (
		<Link
			to={ROUTES.news}
			state={{ slug } satisfies NewsRouteState}
			className={clsx(
				styles["news-card"],
				styles[`news-card--${kind}`]
			)}
		>
			<span className={styles["news-card__meta"]}>
				<MegaphoneIcon size={16} />
				<span className={styles["news-card__kind"]}>{t(`news.kinds.${kind}`)}</span>
				<time
					dateTime={publishedAt}
					className={styles["news-card__date"]}
				>
					{newsDate(publishedAt, new Date(), i18n.language as Locale, "short")}
				</time>
				<Corner isUnread={slugs.includes(slug)} />
			</span>
			<span
				lang={locale}
				className={styles["news-card__title"]}
			>
				{title}
			</span>
			<HolidayCapWidget place="news" />
		</Link>
	);
}

Latest.displayName = "NewsCard.Latest";

const Maintenance = ({ text }: { text: string }) => {
	const { t, i18n } = useTranslation();
	const { topics: { maintenance } } = useLive();
	const until = maintenance?.isOn ? maintenance.until : null;
	const end = until && shortEndTimeOf(new Date(until), new Date(), i18n.language as Locale);

	return (
		<TooltipWidget
			text={`${text} ${t("news-card.hint")}`}
			isWide
		>
			<Link
				to={ROUTES.news}
				className={clsx(
					styles["news-card"],
					styles["news-card--maintenance"]
				)}
			>
				<span className={styles["news-card__meta"]}>
					<SettingIcon size={16} />
					<span className={styles["news-card__kind"]}>{t("news-card.maintenance")}</span>
					{end && <span className={styles["news-card__date"]}>{t("news-card.until", { time: end })}</span>}
				</span>
				<span className={styles["news-card__title"]}>{maintenance?.isOn ? maintenance.messages[i18n.language as Locale] : text}</span>
			</Link>
		</TooltipWidget>
	);
}

Maintenance.displayName = "NewsCard.Maintenance";

const Skeleton = () => (
	<div
		aria-hidden
		className={styles["news-card"]}
	>
		<span className={styles["news-card__line"]} />
		<span className={styles["news-card__line"]} />
	</div>
);

Skeleton.displayName = "NewsCard.Skeleton";

export const NewsCard = { Corner, Latest, Maintenance, Skeleton }