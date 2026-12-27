import { invoke } from "@tauri-apps/api/core";
import { Instance } from "@/renderer/main_window/interfaces/instance.interface";

export const instancesApi = {
	getInstances: () => invoke<Instance[]>("get_instances")
}