import { AnimatePresence, motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { fadeAnimated } from "@/renderer/main_window/animated/fade.animated";
import { useLive } from "@/renderer/main_window/context/live.context";
import styles from "@/renderer/main_window/widget/online-count/online-count.module.scss";
import { WholePixelText } from "@/shared/widget";

export const OnlineCountWidget = () => {
	const { t, i18n } = useTranslation();
	const { status, topics: { online = 0 } } = useLive();
	const isShown = status === "online" && online > 0;

	return (
		<AnimatePresence initial={false}>
			{isShown && (
				<motion.p
					variants={fadeAnimated}
					initial="initial"
					animate="animate"
					exit="exit"
					className={styles["online-count"]}
				>
					<span
						className={styles["online-count__dot"]}
						aria-hidden
					/>
					<WholePixelText>{t("home.online", { number: online.toLocaleString(i18n.language) })}</WholePixelText>
				</motion.p>
			)}
		</AnimatePresence>
	);
}

OnlineCountWidget.displayName = "OnlineCountWidget";