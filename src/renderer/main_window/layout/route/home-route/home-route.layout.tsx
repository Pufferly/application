import { Outlet } from "react-router";
import { GameProvider } from "@/renderer/main_window/context/game.context";
import { InstancesProvider } from "@/renderer/main_window/context/instances.context";
import { UnreadNewsProvider } from "@/renderer/main_window/context/unread-news.context";
import { PlayerProps } from "@/renderer/main_window/interfaces/account.interface";
import styles from "@/renderer/main_window/layout/route/home-route/home-route.module.scss";
import { HomeSidebarLayout } from "@/renderer/main_window/layout/route/home-route/home-sidebar.layout";

export const HomeRouteLayout = ({ profile, skin }: PlayerProps) => (
	<UnreadNewsProvider key={profile.id}>
		<InstancesProvider>
			<GameProvider>
				<div className={styles["home"]}>
					<HomeSidebarLayout
						profile={profile}
						skin={skin}
					/>
					<div className={styles["home__content"]}>
						<Outlet />
					</div>
				</div>
			</GameProvider>
		</InstancesProvider>
	</UnreadNewsProvider>
);

HomeRouteLayout.displayName = "HomeRouteLayout";