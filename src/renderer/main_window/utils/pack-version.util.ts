import { LOADER_NAMES } from "@/renderer/main_window/constants/loader.constant";
import { PackVersion } from "@/renderer/main_window/interfaces/catalog.interface";

export const latestOf = (versions: PackVersion[]): PackVersion | undefined => versions.find(({ kind }) => kind === "release") ?? versions[0];

export const gameOf = ({ loader, minecraftVersion }: PackVersion): string => `${LOADER_NAMES[loader]} · ${minecraftVersion}`;