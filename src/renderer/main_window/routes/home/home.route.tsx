import { useTranslation } from "react-i18next";
import styles from "@/renderer/main_window/routes/home/home.module.scss";

export const HomeRoute = () => {
	const { t } = useTranslation();

	return <h1 className={styles["home__title"]}>{t("home.title")}</h1>;
}

HomeRoute.displayName = "HomeRoute";