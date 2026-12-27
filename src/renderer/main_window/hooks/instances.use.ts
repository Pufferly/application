import { useEffect, useState } from "react";
import { instancesApi } from "@/api/instances.api";
import { Instance } from "@/renderer/main_window/interfaces/instance.interface";

export const useInstances = (): Instance[] | null => {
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

	return instances;
}