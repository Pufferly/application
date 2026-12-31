import { BoxIcon, CategoryIcon, HomeIcon, MonitorIcon, NewsIcon, ProfileIcon, ShieldIcon, ShirtIcon } from "@/assets/icons/iconly/bold";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";

export const MAIN_ITEMS = [
	{ name: "home", icon: HomeIcon, route: ROUTES.home },
	{ name: "news", icon: NewsIcon, route: ROUTES.news }
] as const;

export const PLAYER_ITEMS = [
	{ name: "instances", icon: CategoryIcon, route: ROUTES.instances },
	{ name: "catalog", icon: BoxIcon, route: ROUTES.catalog },
	{ name: "skins", icon: ShirtIcon, route: ROUTES.skins }
] as const;

export const ACCOUNT_ITEMS = [
	{ name: "profile", icon: ProfileIcon, route: ROUTES.account },
	{ name: "security", icon: ShieldIcon, route: null },
	{ name: "devices", icon: MonitorIcon, route: null }
] as const;