import { invoke } from "@tauri-apps/api/core";
import { CatalogPage, CatalogSearch, PopularPacks } from "@/renderer/main_window/interfaces/catalog.interface";

export const catalogApi = {
	getPopularPacks: () => invoke<PopularPacks>("get_popular_packs"),
	searchPacks: (search: CatalogSearch) => invoke<CatalogPage>("search_packs", { search })
}