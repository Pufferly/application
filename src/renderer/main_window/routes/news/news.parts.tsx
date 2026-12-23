import clsx from "clsx";
import { useTranslation } from "react-i18next";
import { NewsIcon } from "@/assets/icons/iconly/bold";
import { NEWS_FILTERS, SKELETON_ROWS } from "@/renderer/main_window/constants/news.constant";
import { useNewsImage } from "@/renderer/main_window/hooks/news-image.use";
import { NewsCard, NewsFeed, NewsFilter } from "@/renderer/main_window/interfaces/news.interface";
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
	onOpen: (slug: string) => void;
}

const Row = ({ card: { slug, kind, publishedAt, title, locale }, isOpen, onOpen }: RowProps) => {
	const { i18n } = useTranslation();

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
	onOpen: (slug: string) => void;
	onMore: () => void;
}

const List = ({ feed: { news, hasMore, status }, slug, onOpen, onMore }: ListProps) => {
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
	const { image, isFailed } = useNewsImage(path);
	if (isFailed) return null;

	return (
		<div className={styles["news__cover"]}>
			{image && (
				<img
					src={image}
					alt=""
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
		className={styles["news__columns"]}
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

export const News = { Filters, Kind, Row, List, Cover, TextSkeleton, Article, Skeleton, Message }