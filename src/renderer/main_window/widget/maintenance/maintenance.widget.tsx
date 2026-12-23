import { AnimatePresence, motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { SettingIcon } from "@/assets/icons/iconly/bold";
import { noticeAnimated } from "@/renderer/main_window/animated/notice.animated";
import { useMaintenanceText } from "@/renderer/main_window/hooks/maintenance-text.use";
import styles from "@/renderer/main_window/widget/maintenance/maintenance.module.scss";

export const MaintenanceWidget = () => {
	const { t } = useTranslation();
	const text = useMaintenanceText();

	return (
		<div role="status">
			<AnimatePresence initial={false}>
				{text && (
					<motion.div
						variants={noticeAnimated}
						initial="initial"
						animate="animate"
						exit="exit"
						className={styles["maintenance"]}
					>
						<div className={styles["maintenance__space"]}>
							<div className={styles["maintenance__plate"]}>
								<span className={styles["maintenance__icon"]}>
									<SettingIcon size={20} />
								</span>
								<div className={styles["maintenance__content"]}>
									<h2 className={styles["maintenance__title"]}>{t("home.maintenance.title")}</h2>
									<p className={styles["maintenance__text"]}>{text}</p>
									<p className={styles["maintenance__hint"]}>{t("home.maintenance.hint")}</p>
								</div>
							</div>
						</div>
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
}

MaintenanceWidget.displayName = "MaintenanceWidget";