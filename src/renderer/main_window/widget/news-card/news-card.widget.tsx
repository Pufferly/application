import { AnimatePresence, motion } from "framer-motion";
import { fadeAnimated } from "@/renderer/main_window/animated/fade.animated";
import { useLatestNews } from "@/renderer/main_window/hooks/latest-news.use";
import { useMaintenanceText } from "@/renderer/main_window/hooks/maintenance-text.use";
import { NewsCard } from "@/renderer/main_window/widget/news-card/news-card.parts";

export const NewsCardWidget = () => {
	const maintenanceText = useMaintenanceText();
	const { news, state } = useLatestNews();
	const latest = news ? "latest" : state === "loading" && "loading";
	const shown = maintenanceText ? "maintenance" : latest;

	return (
		<div role="status">
			<AnimatePresence
				initial={false}
				mode="wait"
			>
				{shown && (
					<motion.div
						key={shown === "latest" ? news?.slug : shown}
						variants={fadeAnimated}
						initial="initial"
						animate="animate"
						exit="exit"
					>
						{shown === "maintenance" && maintenanceText && <NewsCard.Maintenance text={maintenanceText} />}
						{shown === "latest" && news && <NewsCard.Latest news={news} />}
						{shown === "loading" && <NewsCard.Skeleton />}
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
}

NewsCardWidget.displayName = "NewsCardWidget";