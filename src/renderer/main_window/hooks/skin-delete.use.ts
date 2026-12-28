import { useState } from "react";
import { useTranslation } from "react-i18next";
import { skinsApi } from "@/api/skins.api";
import { skinErrorText } from "@/renderer/main_window/utils/skins.util";
import { useAsyncLoading } from "@/shared/hooks/async-loading.use";

export const useSkinDelete = (onDeleted: (id: string) => void) => {
	const { t, i18n } = useTranslation();
	const [askedId, setAskedId] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);
	const { isLoading: isDeleting, load } = useAsyncLoading();

	const ask = (id: string) => {
		setError(null);
		setAskedId(id);
	}

	const close = () => {
		if (!isDeleting) setAskedId(null);
	}

	const remove = async () => {
		if (!askedId) return;
		setError(null);
		try {
			await load(() => skinsApi.remove(askedId));
			setAskedId(null);
			onDeleted(askedId);
		} catch (reason) {
			setError(skinErrorText(t, i18n.language, reason));
		}
	}

	return { isAsking: askedId !== null, error, isDeleting, ask, close, remove }
}