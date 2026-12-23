import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router";
import { TickCircleIcon } from "@/assets/icons/iconly/bold";
import { useUnreadNews } from "@/renderer/main_window/context/unread-news.context";
import { useNewsArticle } from "@/renderer/main_window/hooks/news-article.use";
import { useNewsFeed } from "@/renderer/main_window/hooks/news-feed.use";
import { useOfflineReason } from "@/renderer/main_window/hooks/offline-reason.use";
import { NewsFilter, NewsRouteState } from "@/renderer/main_window/interfaces/news.interface";
import styles from "@/renderer/main_window/routes/news/news.module.scss";
import { News } from "@/renderer/main_window/routes/news/news.parts";
import { ButtonWidget, WholePixelText } from "@/shared/widget";

export const NewsRoute = () => {
	const { t } = useTranslation();
	const { state, key } = useLocation();
	const wanted = (state as NewsRouteState | null)?.slug;
	const [filter, setFilter] = useState<NewsFilter>("all");
	const [chosen, setChosen] = useState(wanted);
	const { slugs: unread, isKnown, markRead } = useUnreadNews();
	const { feed, notice, retry, loadNext } = useNewsFeed(filter);
	const { news, status } = feed;
	const offlineReason = useOfflineReason();
	const slug = chosen ?? news[0]?.slug;
	const { article, status: articleStatus, retry: retryArticle } = useNewsArticle(slug);
	const card = news.find(item => item.slug === slug) ?? article;

	useEffect(() => {
		if (wanted) setChosen(wanted);
	}, [key, wanted]);

	useEffect(() => {
		if (articleStatus === "missing") setChosen(undefined);
	}, [articleStatus]);

	useEffect(() => {
		if (status === "ready" && articleStatus === "ready") setChosen(slug);
	}, [status, articleStatus, slug]);

	useEffect(() => {
		if (chosen && articleStatus === "ready" && unread.includes(chosen)) markRead([chosen]);
	}, [chosen, articleStatus, unread, markRead]);

	const showKind = (kind: NewsFilter) => {
		setFilter(kind);
		setChosen(undefined);
	}

	return (
		<section className={styles["news"]}>
			<div>
				<header className={styles["news__header"]}>
					<h1 className={styles["news__title"]}>
						<WholePixelText>{t("news.title")}</WholePixelText>
					</h1>
					<News.Filters
						filter={filter}
						onSelect={showKind}
					/>
					{isKnown && (
						<div className={styles["news__read-all"]}>
							<ButtonWidget
								text={t("news.read-all")}
								variant="secondary"
								icon={TickCircleIcon}
								disabledReason={unread.length === 0 ? t("news.all-read") : undefined}
								onPress={() => markRead(unread)}
							/>
						</div>
					)}
				</header>
				<News.Saved reason={news.length > 0 ? offlineReason : undefined} />
				<News.Notice
					notice={notice}
					isOpen={notice !== null && notice.slug === slug}
					onOpen={setChosen}
				/>
			</div>
			{news.length === 0 && status === "loading" && <News.Skeleton />}
			{news.length === 0 && status === "failed" && (
				<News.Message
					title={t("news.failed.title")}
					text={t("news.failed.text")}
					button={t("news.failed.retry")}
					onPress={retry}
				/>
			)}
			{news.length === 0 && status === "ready" && (
				<News.Message
					title={t(`news.empty.${filter}`)}
					text={t("news.empty.text")}
					button={filter === "all" ? undefined : t("news.empty.show-all")}
					onPress={() => showKind("all")}
				/>
			)}
			{news.length > 0 && (
				<div className={styles["news__columns"]}>
					<News.List
						feed={feed}
						slug={slug}
						unread={unread}
						onOpen={setChosen}
						onMore={loadNext}
					/>
					<News.Article
						key={slug}
						card={card}
						text={article?.text}
						isFailed={articleStatus === "failed"}
						onRetry={retryArticle}
					/>
				</div>
			)}
		</section>
	);
}

NewsRoute.displayName = "NewsRoute";