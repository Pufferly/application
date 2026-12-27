import { LOADERS } from "@/renderer/main_window/constants/loader.constant";

export type Loader = typeof LOADERS[number];
export type LoaderFilter = Loader | "all";

export interface Instance {
	id: string;
	name: string;
	icon: string;
	loader: Loader;
	minecraftVersion: string;
	createdAt: number;
}