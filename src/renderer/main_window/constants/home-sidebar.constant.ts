import { BoxIcon, CategoryIcon, ChatIcon, HomeIcon, NewsIcon, ShirtIcon } from "@/assets/icons/iconly/bold";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";

export const MAIN_ITEMS = [
	{ name: "home", icon: HomeIcon, route: ROUTES.home },
	{ name: "news", icon: NewsIcon, route: ROUTES.news }
] as const;

export const PLAYER_ITEMS = [
	{ name: "instances", icon: CategoryIcon, route: ROUTES.instances },
	{ name: "catalog", icon: BoxIcon, route: ROUTES.catalog },
	{ name: "skins", icon: ShirtIcon, route: ROUTES.skins },
	{ name: "chats", icon: ChatIcon, route: null }
] as const;