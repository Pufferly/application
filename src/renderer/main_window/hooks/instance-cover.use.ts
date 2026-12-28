import { useEffect, useState } from "react";
import { instancesApi } from "@/api/instances.api";
import { Instance } from "@/renderer/main_window/interfaces/instance.interface";

export const useInstanceCover = ({ id, hasCover }: Instance) => {
	const [cover, setCover] = useState<string | null>(null);
	const [isLoading, setIsLoading] = useState(hasCover);

	useEffect(() => {
		if (!hasCover) return;
		let isActive = true;
		void instancesApi.getCover(id).catch(() => null).then(answer => {
			if (!isActive) return;
			setCover(answer);
			setIsLoading(false);
		});
		return () => {
			isActive = false;
		}
	}, [id, hasCover]);

	return { cover, isLoading }
}