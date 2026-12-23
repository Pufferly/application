import { useEffect } from "react";
import { HashRouter, Navigate, Route, Routes } from "react-router";
import styles from "@/renderer/main_window/app.module.scss";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { LiveProvider } from "@/renderer/main_window/context/live.context";
import { TitleWindowLayout } from "@/renderer/main_window/layout/title-window/title-window.layout";
import { AuthRouteLayout } from "@/renderer/main_window/layout/route/auth-route/auth-route.layout";
import { AuthStartRoute } from "@/renderer/main_window/routes/auth/auth-start/auth-start.route";
import { SignInRoute } from "@/renderer/main_window/routes/auth/sign-in/sign-in.route";
import { hideLoading } from "@/renderer/main_window/utils/loading.util";

export const App = () => {
	useEffect(hideLoading, []);

	return (
		<LiveProvider>
			<div className={styles["app"]}>
				<TitleWindowLayout />
				<main className={styles["app__content"]}>
					<HashRouter>
						<Routes>
							<Route element={<AuthRouteLayout />}>
								<Route
									path={ROUTES.auth}
									element={<AuthStartRoute />}
								/>
								<Route
									path={ROUTES.signIn}
									element={<SignInRoute />}
								/>
							</Route>
							<Route
								path="*"
								element={
									<Navigate
										to={ROUTES.auth}
										replace
									/>
								}
							/>
						</Routes>
					</HashRouter>
				</main>
			</div>
		</LiveProvider>
	);
}