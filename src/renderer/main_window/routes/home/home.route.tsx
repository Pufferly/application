import { useTranslation } from "react-i18next";
import styles from "@/renderer/main_window/routes/home/home.module.scss";
import { Home } from "@/renderer/main_window/routes/home/home.parts";

export const HomeRoute = () => {
	const { t } = useTranslation();

	return (
		<section className={styles["home"]}>
			<h1 className={styles["home__title"]}>{t("home.title")}</h1>
			<Home.Start />
			<Home.Links />
		</section>
	);
}

HomeRoute.displayName = "HomeRoute";