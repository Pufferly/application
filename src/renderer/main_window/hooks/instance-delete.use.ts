import { useState } from "react";
import { instancesApi } from "@/api/instances.api";
import { useAsyncLoading } from "@/shared/hooks/async-loading.use";

export const useInstanceDelete = (id: string, onDeleted: () => void) => {
	const [isAsking, setIsAsking] = useState(false);
	const [isFailed, setIsFailed] = useState(false);
	const { isLoading: isDeleting, load } = useAsyncLoading();

	const ask = () => {
		setIsFailed(false);
		setIsAsking(true);
	}

	const close = () => {
		if (!isDeleting) setIsAsking(false);
	}

	const remove = async () => {
		setIsFailed(false);
		try {
			await load(() => instancesApi.deleteInstance(id));
			onDeleted();
		} catch {
			setIsFailed(true);
		}
	}

	return { isAsking, isFailed, isDeleting, ask, close, remove }
}