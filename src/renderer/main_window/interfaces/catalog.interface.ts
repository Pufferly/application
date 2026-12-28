import { PACK_SORTS } from "@/renderer/main_window/constants/catalog.constant";
import { Loader } from "@/renderer/main_window/interfaces/instance.interface";

export interface PopularPack {
	slug: string;
	url: string;
	title: string;
	description: string;
	image: string | null;
	isIcon: boolean;
	loader: string | null;
	minecraftVersion: string | null;
}

export interface PopularPacks {
	packs: PopularPack[];
	isFresh: boolean;
}

export type PackSort = typeof PACK_SORTS[number];
export type PackLoader = Exclude<Loader, "vanilla">;

export interface CatalogFilters {
	text: string;
	minecraftVersion: string | null;
	loader: PackLoader | null;
	sort: PackSort;
}

export interface CatalogSearch extends CatalogFilters {
	page: number;
}

export interface CatalogPack {
	slug: string;
	url: string;
	title: string;
	author: string;
	description: string;
	icon: string | null;
	downloads: number;
	updatedAt: string;
	loaders: PackLoader[];
	minecraftVersion: string | null;
}

export interface CatalogPage {
	packs: CatalogPack[];
	hasMore: boolean;
}