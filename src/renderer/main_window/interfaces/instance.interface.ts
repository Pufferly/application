import { LOADERS } from "@/renderer/main_window/constants/loader.constant";

export type Loader = typeof LOADERS[number];
export type LoaderFilter = Loader | "all";

export interface NewInstance {
	name: string;
	icon: string;
	loader: Loader;
	minecraftVersion: string;
	loaderVersion: string | null;
}

export interface PackOrigin {
	projectId: string;
	slug: string;
	versionId: string;
	version: string;
}

export interface Instance extends NewInstance {
	id: string;
	hasCover: boolean;
	createdAt: number;
	lastPlayedAt: number | null;
	playedSeconds: number;
	pack?: PackOrigin;
}

export interface LoaderVersions {
	versions: string[];
	recommended: string | null;
	nearest: string | null;
}

export interface GameItem {
	id: string;
	name: string;
}

export interface InstancesRouteState {
	isCreating?: boolean;
}