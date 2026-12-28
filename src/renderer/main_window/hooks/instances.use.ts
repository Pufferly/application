import { useCallback, useEffect, useState } from "react";
import { instancesApi } from "@/api/instances.api";
import { Instance } from "@/renderer/main_window/interfaces/instance.interface";

export const useInstances = () => {
	const [instances, setInstances] = useState<Instance[] | null>(null);

	useEffect(() => {
		let isActive = true;
		instancesApi.getInstances()
			.catch(() => [])
			.then(answer => {
				if (isActive) setInstances(answer);
			});
		return () => {
			isActive = false;
		}
	}, []);

	const add = useCallback((instance: Instance) => setInstances(known => [instance, ...known ?? []]), []);

	return { instances, add }
}