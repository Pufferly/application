import { AnimatePresence, motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { useMatch } from "react-router";
import { fadeSlideYAnimated } from "@/renderer/main_window/animated/fade-slide-y.animated";
import { ACCOUNT_ITEMS, MAIN_ITEMS, PLAYER_ITEMS } from "@/renderer/main_window/constants/home-sidebar.constant";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { useInstances } from "@/renderer/main_window/context/instances.context";
import { useUnreadNews } from "@/renderer/main_window/context/unread-news.context";
import { PlayerProps } from "@/renderer/main_window/interfaces/account.interface";
import styles from "@/renderer/main_window/layout/route/home-route/home-sidebar.module.scss";
import { HomeSidebar } from "@/renderer/main_window/layout/route/home-route/home-sidebar.parts";
import { AccountMenuWidget } from "@/renderer/main_window/widget/account-menu/account-menu.widget";
import { HolidayTitleWidget } from "@/renderer/main_window/widget/holiday-logo/holiday-logo.widget";
import { NewsCardWidget } from "@/renderer/main_window/widget/news-card/news-card.widget";

const HomeMenu = () => {
	const { t } = useTranslation();
	const { slugs } = useUnreadNews();

	return (
		<>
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
		</>
	);
}

HomeMenu.displayName = "HomeSidebarLayout.HomeMenu";

const AccountMode = () => {
	const { t } = useTranslation();

	return (
		<>
			<div className={styles["home-sidebar__title"]}>
				<HolidayTitleWidget height={36} />
			</div>
			<nav
				aria-label={t("account.title")}
				className={styles["home-sidebar__nav"]}
			>
				<HomeSidebar.Group label={t("account.title")}>
					{ACCOUNT_ITEMS.map(({ name, icon, route }) => (
						<HomeSidebar.Item
							key={name}
							text={t(`account.sections.${name}`)}
							icon={icon}
							route={route}
						/>
					))}
				</HomeSidebar.Group>
			</nav>
		</>
	);
}

AccountMode.displayName = "HomeSidebarLayout.AccountMode";

export const HomeSidebarLayout = ({ profile, skin }: PlayerProps) => {
	const id = useMatch(ROUTES.instanceConfigure)?.params.id;
	const isAccount = useMatch(ROUTES.account) !== null;
	const { instances } = useInstances();
	const instance = instances?.find(item => item.id === id);
	const mode = instance ? "configure" : isAccount ? "account" : "home";

	return (
		<aside className={styles["home-sidebar"]}>
			<HomeSidebar.Effect />
			<AnimatePresence
				mode="wait"
				initial={false}
			>
				<motion.div
					key={mode}
					variants={fadeSlideYAnimated}
					initial="initial"
					animate="animate"
					exit="exit"
					className={styles["home-sidebar__mode"]}
				>
					{instance && <HomeSidebar.Configure instance={instance} />}
					{mode === "account" && <AccountMode />}
					{mode === "home" && <HomeMenu />}
				</motion.div>
			</AnimatePresence>
			<div className={styles["home-sidebar__bottom"]}>
				{mode === "home" && <NewsCardWidget />}
				<AccountMenuWidget
					profile={profile}
					skin={skin}
				/>
			</div>
		</aside>
	);
}

HomeSidebarLayout.displayName = "HomeSidebarLayout";