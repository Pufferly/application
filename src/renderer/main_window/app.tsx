import { useEffect } from "react";
import { HashRouter } from "react-router";
import styles from "@/renderer/main_window/app.module.scss";
import { AccountProvider } from "@/renderer/main_window/context/account.context";
import { GameProvider } from "@/renderer/main_window/context/game.context";
import { HolidayProvider } from "@/renderer/main_window/context/holiday.context";
import { LiveProvider } from "@/renderer/main_window/context/live.context";
import { RoleIconsProvider } from "@/renderer/main_window/context/role-icons.context";
import { SettingsProvider } from "@/renderer/main_window/context/settings.context";
import { TermsPopupLayout } from "@/renderer/main_window/layout/terms-popup/terms-popup.layout";
import { TitleWindowLayout } from "@/renderer/main_window/layout/title-window/title-window.layout";
import { AppRoutes } from "@/renderer/main_window/routes/app.routes";
import { hideLoading } from "@/renderer/main_window/utils/loading.util";
import { ComposeProvidersWidget } from "@/shared/widget";

const PROVIDERS = [LiveProvider, HolidayProvider, RoleIconsProvider, AccountProvider, SettingsProvider, GameProvider];

export const App = () => {
	useEffect(hideLoading, []);

	return (
		<ComposeProvidersWidget providers={PROVIDERS}>
			<HashRouter>
				<div className={styles["app"]}>
					<TitleWindowLayout />
					<main className={styles["app__content"]}>
						<AppRoutes />
					</main>
					<TermsPopupLayout />
				</div>
			</HashRouter>
		</ComposeProvidersWidget>
	);
}