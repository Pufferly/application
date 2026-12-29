import { PACK_SORTS, PACK_SOURCES } from "@/renderer/main_window/constants/catalog.constant";
import { Loader } from "@/renderer/main_window/interfaces/instance.interface";

export type PackSource = keyof typeof PACK_SOURCES;

export interface PopularPack {
	source: PackSource;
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
	source: PackSource;
	text: string;
	minecraftVersion: string | null;
	loader: PackLoader | null;
	sort: PackSort;
}

export interface CatalogSearch extends CatalogFilters {
	page: number;
}

export interface CatalogPack {
	source: PackSource;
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

export interface PackPicture {
	url: string;
	fullUrl: string;
	title: string | null;
}

export interface PackDetails {
	slug: string;
	url: string;
	title: string;
	author: string | null;
	body: string;
	icon: string | null;
	cover: string | null;
	gallery: PackPicture[];
	downloads: number;
	updatedAt: string;
	license: string | null;
	loaders: PackLoader[];
	minecraftVersion: string | null;
}

export interface PackVersion {
	id: string;
	number: string;
	kind: string;
	loader: Loader;
	minecraftVersion: string;
	publishedAt: string;
	downloads: number;
}

export interface ChosenPack {
	slug: string;
	versionId: string;
	name: string;
}

export interface PackInstall {
	id: string;
	slug: string;
	name: string;
	loader: Loader;
	minecraftVersion: string;
}

export type PackTab = "description" | "versions" | "gallery";