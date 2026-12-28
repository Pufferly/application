import { invoke } from "@tauri-apps/api/core";
import { Instance, Loader, LoaderVersions, NewInstance } from "@/renderer/main_window/interfaces/instance.interface";

export const instancesApi = {
	getInstances: () => invoke<Instance[]>("get_instances"),
	createInstance: (instance: NewInstance) => invoke<Instance>("create_instance", { instance }),
	getMinecraftVersions: () => invoke<string[]>("get_minecraft_versions"),
	getLoaderVersions: (loader: Loader, minecraftVersion: string) => invoke<LoaderVersions>("get_loader_versions", { loader, minecraftVersion })
}