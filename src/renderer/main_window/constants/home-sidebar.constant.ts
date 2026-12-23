import { BoxIcon, CategoryIcon, ChatIcon, HomeIcon, NewsIcon, ShirtIcon } from "@/assets/icons/iconly/bold";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";

export const MAIN_ITEMS = [
	{ name: "home", icon: HomeIcon, route: ROUTES.home },
	{ name: "news", icon: NewsIcon, route: ROUTES.news, isOnlineOnly: true }
] as const;

export const PLAYER_ITEMS = [
	{ name: "instances", icon: CategoryIcon, route: null },
	{ name: "catalog", icon: BoxIcon, route: null },
	{ name: "skins", icon: ShirtIcon, route: null },
	{ name: "chats", icon: ChatIcon, route: null }
] as const;