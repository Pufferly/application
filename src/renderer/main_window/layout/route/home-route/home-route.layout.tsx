import { Outlet } from "react-router";
import { GameProvider } from "@/renderer/main_window/context/game.context";
import { InstancesProvider } from "@/renderer/main_window/context/instances.context";
import { PackInstallsProvider } from "@/renderer/main_window/context/pack-installs.context";
import { UnreadNewsProvider } from "@/renderer/main_window/context/unread-news.context";
import { PlayerProps } from "@/renderer/main_window/interfaces/account.interface";
import styles from "@/renderer/main_window/layout/route/home-route/home-route.module.scss";
import { HomeSidebarLayout } from "@/renderer/main_window/layout/route/home-route/home-sidebar.layout";
import { mainNameOf } from "@/renderer/main_window/utils/profile.util";
import { PanelQuestionWidget } from "@/renderer/main_window/widget/panel-question/panel-question.widget";

export const HomeRouteLayout = ({ profile, skin }: PlayerProps) => (
	<UnreadNewsProvider key={profile.id}>
		<InstancesProvider>
			<GameProvider>
				<PackInstallsProvider>
					<div className={styles["home"]}>
						<HomeSidebarLayout
							profile={profile}
							skin={skin}
						/>
						<div className={styles["home__content"]}>
							<Outlet />
						</div>
					</div>
					<PanelQuestionWidget name={mainNameOf(profile)} />
				</PackInstallsProvider>
			</GameProvider>
		</InstancesProvider>
	</UnreadNewsProvider>
);

HomeRouteLayout.displayName = "HomeRouteLayout";