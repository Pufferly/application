import { useEffect } from "react";
import styles from "@/renderer/main_window/app.module.scss";
import { LiveProvider } from "@/renderer/main_window/context/live.context";
import { TitleWindowLayout } from "@/renderer/main_window/layout/title-window/title-window.layout";
import { AuthStartRoute } from "@/renderer/main_window/routes/auth/auth-start/auth-start.route";
import { finishProgress } from "@/renderer/main_window/utils/progress.util";

export const App = () => {
	useEffect(finishProgress, []);

	return (
		<LiveProvider>
			<div className={styles["app"]}>
				<TitleWindowLayout />
				<main className={styles["app__content"]}>
					<AuthStartRoute />
				</main>
			</div>
		</LiveProvider>
	);
}