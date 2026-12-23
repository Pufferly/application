import { useEffect } from "react";
import { HashRouter } from "react-router";
import styles from "@/renderer/main_window/app.module.scss";
import { AccountProvider } from "@/renderer/main_window/context/account.context";
import { LiveProvider } from "@/renderer/main_window/context/live.context";
import { TitleWindowLayout } from "@/renderer/main_window/layout/title-window/title-window.layout";
import { AppRoutes } from "@/renderer/main_window/routes/app.routes";
import { hideLoading } from "@/renderer/main_window/utils/loading.util";

export const App = () => {
	useEffect(hideLoading, []);

	return (
		<LiveProvider>
			<AccountProvider>
				<div className={styles["app"]}>
					<TitleWindowLayout />
					<main className={styles["app__content"]}>
						<HashRouter>
							<AppRoutes />
						</HashRouter>
					</main>
				</div>
			</AccountProvider>
		</LiveProvider>
	);
}