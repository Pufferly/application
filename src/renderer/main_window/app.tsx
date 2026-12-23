import styles from "@/renderer/main_window/app.module.scss";
import { TitleWindowLayout } from "@/renderer/main_window/layout/title-window/title-window.layout";
import { AuthStartRoute } from "@/renderer/main_window/routes/auth/auth-start/auth-start.route";

export const App = () => (
	<div className={styles["app"]}>
		<TitleWindowLayout />
		<main className={styles["app__content"]}>
			<AuthStartRoute />
		</main>
	</div>
);