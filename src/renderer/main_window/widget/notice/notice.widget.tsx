import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import { InfoCircleIcon } from "@/assets/icons/iconly/bold";
import { noticeAnimated } from "@/renderer/main_window/animated/notice.animated";
import styles from "@/renderer/main_window/widget/notice/notice.module.scss";

export const NoticeWidget = ({ text, isError = false }: { text: string | null; isError?: boolean }) => (
	<div role="status">
		<AnimatePresence initial={false}>
			{text && (
				<motion.div
					variants={noticeAnimated}
					initial="initial"
					animate="animate"
					exit="exit"
					className={styles["notice"]}
				>
					<div className={styles["notice__space"]}>
						<div
							className={clsx(
								styles["notice__plate"],
								{
									[styles["notice__plate--error"]]: isError
								}
							)}
						>
							<InfoCircleIcon
								size={20}
								className={styles["notice__icon"]}
							/>
							<p className={styles["notice__text"]}>{text}</p>
						</div>
					</div>
				</motion.div>
			)}
		</AnimatePresence>
	</div>
);

NoticeWidget.displayName = "NoticeWidget";