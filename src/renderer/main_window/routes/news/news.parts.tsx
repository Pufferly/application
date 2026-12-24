import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { newsApi } from "@/api/news.api";
import { DangerIcon, InfoCircleIcon, NewsIcon } from "@/assets/icons/iconly/bold";
import { fadeAnimated } from "@/renderer/main_window/animated/fade.animated";
import { noticeAnimated } from "@/renderer/main_window/animated/notice.animated";
import { NEWS_FILTERS, SKELETON_ROWS } from "@/renderer/main_window/constants/news.constant";
import { useRemoteImage } from "@/renderer/main_window/hooks/remote-image.use";
import { NewsCard, NewsFeed, NewsFilter, NewsNotice } from "@/renderer/main_window/interfaces/news.interface";
import styles from "@/renderer/main_window/routes/news/news.module.scss";
import { newsDate, newsGroupsOf, newsTime } from "@/renderer/main_window/utils/news.util";
import { RichTextWidget } from "@/renderer/main_window/widget/rich-text/rich-text.widget";
import { Locale } from "@/shared/interfaces/localization.interface";
import { ButtonWidget, WholePixelText } from "@/shared/widget";

interface FiltersProps {
	filter: NewsFilter;
	onSelect: (filter: NewsFilter) => void;
}

const Filters = ({ filter, onSelect }: FiltersProps) => {
	const { t } = useTranslation();

	return (
		<div
			role="group"
			aria-label={t("news.filter")}
			className={styles["news__filters"]}
		>
			{NEWS_FILTERS.map(item => (
				<button
					key={item}
					type="button"
					aria-pressed={item === filter}
					className={clsx(
						styles["news__filter"],
						{
							[styles["news__filter--selected"]]: item === filter
						}
					)}
					onClick={() => onSelect(item)}
				>
					<WholePixelText>{t(`news.filters.${item}`)}</WholePixelText>
				</button>
			))}
		</div>
	);
}

Filters.displayName = "News.Filters";

const Saved = ({ reason }: { reason: string | undefined }) => {
	const { t } = useTranslation();

	return (
		<AnimatePresence initial={false}>
			{reason && (
				<motion.div
					variants={noticeAnimated}
					initial="initial"
					animate="animate"
					exit="exit"
					className={styles["news__notice"]}
				>
					<p className={styles["news__saved"]}>
						<InfoCircleIcon size={16} />
						{reason}. {t("news.saved")}
					</p>
				</motion.div>
			)}
		</AnimatePresence>
	);
}

Saved.displayName = "News.Saved";

interface NoticeProps {
	notice: NewsNotice | null;
	isOpen: boolean;
	onOpen: (slug: string) => void;
}

const Notice = ({ notice, isOpen, onOpen }: NoticeProps) => {
	const { t } = useTranslation();

	return (
		<AnimatePresence initial={false}>
			{notice && (
				<motion.div
					variants={noticeAnimated}
					initial="initial"
					animate="animate"
					exit="exit"
					className={styles["news__notice"]}
				>
					<div className={styles["news__notice-space"]}>
						<div className={styles["news__notice-plate"]}>
							<DangerIcon size={20} />
							<p
								lang={notice.locale}
								className={styles["news__notice-text"]}
							>
								<strong className={styles["news__notice-title"]}>{notice.title}</strong> · {notice.summary}
							</p>
							<ButtonWidget
								text={t("news.pinned.read")}
								variant="secondary"
								disabledReason={isOpen ? t("news.pinned.open") : undefined}
								onPress={() => onOpen(notice.slug)}
							/>
						</div>
					</div>
				</motion.div>
			)}
		</AnimatePresence>
	);
}

Notice.displayName = "News.Notice";

const Kind = ({ kind }: Pick<NewsCard, "kind">) => {
	const { t } = useTranslation();

	return (
		<span
			className={clsx(
				styles["news__kind"],
				styles[`news__kind--${kind}`]
			)}
		>
			<WholePixelText>{t(`news.kinds.${kind}`)}</WholePixelText>
		</span>
	);
}

Kind.displayName = "News.Kind";

interface RowProps {
	card: NewsCard;
	isOpen: boolean;
	isUnread: boolean;
	onOpen: (slug: string) => void;
}

const Row = ({ card: { slug, kind, publishedAt, title, locale }, isOpen, isUnread, onOpen }: RowProps) => {
	const { t, i18n } = useTranslation();

	return (
		<li>
			<button
				type="button"
				aria-current={isOpen}
				className={clsx(
					styles["news__row"],
					{
						[styles["news__row--open"]]: isOpen
					}
				)}
				onClick={() => onOpen(slug)}
			>
				<AnimatePresence initial={false}>
					{isUnread && (
						<motion.span
							variants={fadeAnimated}
							initial="initial"
							animate="animate"
							exit="exit"
							role="img"
							aria-label={t("news.unread")}
							className={styles["news__dot"]}
						/>
					)}
				</AnimatePresence>
				<span className={styles["news__meta"]}>
					<Kind kind={kind} />
					<time dateTime={publishedAt}>{newsDate(publishedAt, new Date(), i18n.language as Locale)}</time>
				</span>
				<span
					lang={locale}
					className={styles["news__row-title"]}
				>
					{title}
				</span>
			</button>
		</li>
	);
}

Row.displayName = "News.Row";

interface ListProps {
	feed: NewsFeed;
	slug: string | undefined;
	unread: string[];
	onOpen: (slug: string) => void;
	onMore: () => void;
}

const List = ({ feed: { news, hasMore, status }, slug, unread, onOpen, onMore }: ListProps) => {
	const { t } = useTranslation();

	return (
		<div className={styles["news__list"]}>
			{newsGroupsOf(news, new Date()).map(group => (
				<section
					key={group.name}
					className={styles["news__group"]}
				>
					<h2 className={styles["news__group-title"]}>{t(`news.groups.${group.name}`)}</h2>
					<ul className={styles["news__rows"]}>
						{group.news.map(card => (
							<Row
								key={card.slug}
								card={card}
								isOpen={card.slug === slug}
								isUnread={unread.includes(card.slug)}
								onOpen={onOpen}
							/>
						))}
					</ul>
				</section>
			))}
			{hasMore && (
				<ButtonWidget
					text={t(status === "failed" ? "news.failed.retry" : "news.more")}
					variant="secondary"
					isWide
					isLoading={status === "loading"}
					onPress={onMore}
				/>
			)}
		</div>
	);
}

List.displayName = "News.List";

const Cover = ({ path }: { path: string }) => {
	const { image, isFailed } = useRemoteImage(path, newsApi.getImage);
	if (isFailed) return null;

	return (
		<div className={styles["news__cover"]}>
			{image && (
				<img
					src={image}
					alt=""
					decoding="sync"
					className={styles["news__image"]}
				/>
			)}
		</div>
	);
}

Cover.displayName = "News.Cover";

const TextSkeleton = () => (
	<div
		aria-hidden
		className={styles["news__lines"]}
	>
		<span className={styles["news__line"]} />
		<span className={styles["news__line"]} />
		<span className={styles["news__line"]} />
	</div>
);

TextSkeleton.displayName = "News.TextSkeleton";

interface ArticleProps {
	card: NewsCard | null;
	text: string | undefined;
	isFailed: boolean;
	onRetry: () => void;
}

const Article = ({ card, text, isFailed, onRetry }: ArticleProps) => {
	const { t, i18n } = useTranslation();
	const locale = i18n.language as Locale;

	return (
		<article className={styles["news__article"]}>
			<div className={styles["news__article-content"]}>
				{card && (
					<>
						{card.image && <Cover path={card.image} />}
						<div className={styles["news__meta"]}>
							<Kind kind={card.kind} />
							<time dateTime={card.publishedAt}>
								{newsDate(card.publishedAt, new Date(), locale)}, {newsTime(card.publishedAt, locale)}
							</time>
							{card.locale !== locale && <span>{t(`news.languages.${card.locale}`)}</span>}
						</div>
						<h2
							lang={card.locale}
							className={styles["news__article-title"]}
						>
							{card.title}
						</h2>
						<p
							lang={card.locale}
							className={styles["news__summary"]}
						>
							{card.summary}
						</p>
					</>
				)}
				{text !== undefined && (
					<div lang={card?.locale}>
						<RichTextWidget text={text} />
					</div>
				)}
				{text === undefined && !isFailed && <TextSkeleton />}
				{text === undefined && isFailed && (
					<div className={styles["news__problem"]}>
						<p>{t("news.failed.text")}</p>
						<ButtonWidget
							text={t("news.failed.retry")}
							variant="secondary"
							onPress={onRetry}
						/>
					</div>
				)}
			</div>
		</article>
	);
}

Article.displayName = "News.Article";

const Skeleton = () => (
	<div
		aria-hidden
		className={clsx(
			styles["news__columns"],
			styles["news__columns--loading"]
		)}
	>
		<div className={styles["news__list"]}>
			{SKELETON_ROWS.map(row => (
				<div
					key={row}
					className={styles["news__row"]}
				>
					<span className={styles["news__line"]} />
					<span className={styles["news__line"]} />
				</div>
			))}
		</div>
		<div className={styles["news__article"]}>
			<div className={styles["news__article-content"]}>
				<div className={styles["news__cover"]} />
				<TextSkeleton />
			</div>
		</div>
	</div>
);

Skeleton.displayName = "News.Skeleton";

interface MessageProps {
	title: string;
	text: string;
	button?: string;
	onPress: () => void;
}

const Message = ({ title, text, button, onPress }: MessageProps) => (
	<div
		role="status"
		className={styles["news__message"]}
	>
		<span className={styles["news__message-icon"]}>
			<NewsIcon size={32} />
		</span>
		<h2 className={styles["news__message-title"]}>{title}</h2>
		<p className={styles["news__message-text"]}>{text}</p>
		{button && (
			<ButtonWidget
				text={button}
				variant="secondary"
				onPress={onPress}
			/>
		)}
	</div>
);

Message.displayName = "News.Message";

export const News = { Filters, Saved, Notice, Kind, Row, List, Cover, TextSkeleton, Article, Skeleton, Message }