import { useTranslation } from "react-i18next";
import { MAIN_ITEMS, PLAYER_ITEMS } from "@/renderer/main_window/constants/home-sidebar.constant";
import { useUnreadNews } from "@/renderer/main_window/context/unread-news.context";
import { PlayerProps } from "@/renderer/main_window/interfaces/account.interface";
import styles from "@/renderer/main_window/layout/route/home-route/home-sidebar.module.scss";
import { HomeSidebar } from "@/renderer/main_window/layout/route/home-route/home-sidebar.parts";
import { AccountMenuWidget } from "@/renderer/main_window/widget/account-menu/account-menu.widget";
import { HolidayTitleWidget } from "@/renderer/main_window/widget/holiday-logo/holiday-logo.widget";
import { NewsCardWidget } from "@/renderer/main_window/widget/news-card/news-card.widget";

export const HomeSidebarLayout = ({ profile, skin }: PlayerProps) => {
	const { t } = useTranslation();
	const { slugs } = useUnreadNews();

	return (
		<aside className={styles["home-sidebar"]}>
			<HomeSidebar.Snow />
			<div className={styles["home-sidebar__title"]}>
				<HolidayTitleWidget height={36} />
			</div>
			<nav
				aria-label={t("home-sidebar.label")}
				className={styles["home-sidebar__nav"]}
			>
				{MAIN_ITEMS.map(item => (
					<HomeSidebar.Item
						key={item.name}
						{...item}
						count={item.name === "news" ? slugs.length : 0}
					/>
				))}
				<HomeSidebar.Group label={t("home-sidebar.player")}>
					{PLAYER_ITEMS.map(item => (
						<HomeSidebar.Item
							key={item.name}
							{...item}
						/>
					))}
				</HomeSidebar.Group>
			</nav>
			<div className={styles["home-sidebar__bottom"]}>
				<NewsCardWidget />
				<AccountMenuWidget
					profile={profile}
					skin={skin}
				/>
			</div>
		</aside>
	);
}

HomeSidebarLayout.displayName = "HomeSidebarLayout";