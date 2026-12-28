import { useEffect, useState } from "react";
import { instancesApi } from "@/api/instances.api";
import { Instance } from "@/renderer/main_window/interfaces/instance.interface";

export const useInstanceCover = (instance: Instance) => {
	const [cover, setCover] = useState<string | null>(null);
	const [isReady, setIsReady] = useState(!instance.hasCover);

	useEffect(() => {
		if (!instance.hasCover) return;
		let isActive = true;
		void instancesApi.getCover(instance.id).catch(() => null).then(answer => {
			if (!isActive) return;
			setCover(answer);
			setIsReady(true);
		});
		return () => {
			isActive = false;
		}
	}, [instance]);

	return { cover: instance.hasCover ? cover : null, isReady }
}