import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import { InfoCircleIcon, TickCircleIcon } from "@/assets/icons/iconly/bold";
import { noticeAnimated } from "@/renderer/main_window/animated/notice.animated";
import { Notice } from "@/renderer/main_window/interfaces/notice.interface";
import styles from "@/renderer/main_window/widget/notice/notice.module.scss";

export const NoticeWidget = ({ text, kind, action }: Notice) => {
	const Icon = kind === "success" ? TickCircleIcon : InfoCircleIcon;

	return (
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
									styles[`notice__plate--${kind}`]
								)}
							>
								<Icon
									size={20}
									className={styles["notice__icon"]}
								/>
								<p className={styles["notice__text"]}>
									{text}
									{action && (
										<button
											type="button"
											className={styles["notice__action"]}
											onClick={action.onPress}
										>
											{action.text}
										</button>
									)}
								</p>
							</div>
						</div>
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
}

NoticeWidget.displayName = "NoticeWidget";