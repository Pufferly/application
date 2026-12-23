import { useTranslation } from "react-i18next";
import styles from "@/renderer/main_window/routes/home/home.module.scss";
import { Home } from "@/renderer/main_window/routes/home/home.parts";
import { MaintenanceWidget } from "@/renderer/main_window/widget/maintenance/maintenance.widget";
import { OnlineCountWidget } from "@/renderer/main_window/widget/online-count/online-count.widget";
import { StartCardWidget } from "@/renderer/main_window/widget/start-card/start-card.widget";

export const HomeRoute = () => {
	const { t } = useTranslation();

	return (
		<section className={styles["home"]}>
			<div>
				<header className={styles["home__header"]}>
					<h1 className={styles["home__title"]}>{t("home.title")}</h1>
					<OnlineCountWidget />
				</header>
				<MaintenanceWidget />
			</div>
			<StartCardWidget />
			<Home.Links />
		</section>
	);
}

HomeRoute.displayName = "HomeRoute";