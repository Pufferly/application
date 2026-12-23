import styles from "@/app.module.scss";
import { TitleBarLayout } from "@/layouts/title-bar/title-bar.layout";

export const App = () => (
	<div className={styles["app"]}>
		<TitleBarLayout />
		<main className={styles["app__content"]} />
	</div>
);