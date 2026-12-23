import { Outlet } from "react-router";
import { PlayerProps } from "@/renderer/main_window/interfaces/account.interface";
import styles from "@/renderer/main_window/layout/route/home-route/home-route.module.scss";
import { HomeSidebarLayout } from "@/renderer/main_window/layout/route/home-route/home-sidebar.layout";

export const HomeRouteLayout = ({ profile, skin }: PlayerProps) => (
	<div className={styles["home"]}>
		<HomeSidebarLayout
			profile={profile}
			skin={skin}
		/>
		<div className={styles["home__content"]}>
			<Outlet />
		</div>
	</div>
);

HomeRouteLayout.displayName = "HomeRouteLayout";