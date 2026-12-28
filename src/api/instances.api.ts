import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { Instance, Loader, LoaderVersions, NewInstance } from "@/renderer/main_window/interfaces/instance.interface";

export const instancesApi = {
	getInstances: () => invoke<Instance[]>("get_instances"),
	onChanged: (callback: (instance: Instance) => void) => listen<Instance>("instances:changed", ({ payload }) => callback(payload)),
	onAdded: (callback: (instance: Instance) => void) => listen<Instance>("instances:added", ({ payload }) => callback(payload)),
	getCover: (id: string) => invoke<string | null>("get_instance_cover", { id }),
	createInstance: (instance: NewInstance, cover: string | null) => invoke<Instance>("create_instance", { instance, cover }),
	updateInstance: (id: string, instance: NewInstance, cover: string | null) => invoke<Instance>("update_instance", { id, instance, cover }),
	deleteInstance: (id: string) => invoke<void>("delete_instance", { id }),
	getMinecraftVersions: () => invoke<string[]>("get_minecraft_versions"),
	getLoaderVersions: (loader: Loader, minecraftVersion: string) => invoke<LoaderVersions>("get_loader_versions", { loader, minecraftVersion })
}