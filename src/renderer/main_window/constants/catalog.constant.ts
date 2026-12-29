import { LOADERS } from "@/renderer/main_window/constants/loader.constant";
import { CatalogFilters } from "@/renderer/main_window/interfaces/catalog.interface";

export const PACK_SOURCES = { modrinth: "Modrinth", curseforge: "CurseForge" } as const;
export const PACK_SORTS = ["popular", "updated", "newest"] as const;
export const PACK_LOADERS = LOADERS.filter(loader => loader !== "vanilla");
export const ALL_PACKS: CatalogFilters = { source: "modrinth", text: "", minecraftVersion: null, loader: null, sort: "popular" }