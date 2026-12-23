import { useTranslation } from "react-i18next";
import styles from "@/renderer/main_window/routes/home/home.module.scss";
import { Home } from "@/renderer/main_window/routes/home/home.parts";
import { OnlineCountWidget } from "@/renderer/main_window/widget/online-count/online-count.widget";
import { PopularPacksWidget } from "@/renderer/main_window/widget/popular-packs/popular-packs.widget";
import { StartCardWidget } from "@/renderer/main_window/widget/start-card/start-card.widget";

export const HomeRoute = () => {
	const { t } = useTranslation();

	return (
		<section className={styles["home"]}>
			<header className={styles["home__header"]}>
				<h1 className={styles["home__title"]}>{t("home.title")}</h1>
				<OnlineCountWidget />
			</header>
			<StartCardWidget />
			<PopularPacksWidget />
			<Home.Contacts />
		</section>
	);
}

HomeRoute.displayName = "HomeRoute";