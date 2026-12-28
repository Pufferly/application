import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { CatalogPage, CatalogSearch, ChosenPack, PackDetails, PackInstall, PackVersion, PopularPacks } from "@/renderer/main_window/interfaces/catalog.interface";

export const catalogApi = {
	getPopularPacks: () => invoke<PopularPacks>("get_popular_packs"),
	searchPacks: (search: CatalogSearch) => invoke<CatalogPage>("search_packs", { search }),
	getPack: (slug: string) => invoke<PackDetails>("get_pack", { slug }),
	getPackVersions: (slug: string) => invoke<PackVersion[]>("get_pack_versions", { slug })
}

export const packInstallsApi = {
	getState: () => invoke<PackInstall[]>("get_pack_installs"),
	onState: (callback: (installs: PackInstall[]) => void) => listen<PackInstall[]>("packs:installs", ({ payload }) => callback(payload)),
	install: (pack: ChosenPack, cover: string | null) => invoke<void>("install_pack", { pack, cover }),
	stop: (id: string) => invoke<void>("stop_pack_install", { id })
}