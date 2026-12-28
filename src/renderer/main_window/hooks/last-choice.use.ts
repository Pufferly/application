import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { skinErrorText } from "@/renderer/main_window/utils/skins.util";

interface Choice<T> {
	item: T;
}

export const useLastChoice = <T>(send: (item: T) => Promise<void>) => {
	const { t, i18n } = useTranslation();
	const [chosen, setChosen] = useState<Choice<T> | null>(null);
	const [error, setError] = useState<string | null>(null);
	const nextRef = useRef<Choice<T> | null>(null);
	const isBusyRef = useRef(false);

	const choose = async (item: T) => {
		nextRef.current = { item }
		setChosen({ item });
		setError(null);
		if (isBusyRef.current) return;
		isBusyRef.current = true;
		while (nextRef.current) {
			const next: Choice<T> = nextRef.current;
			nextRef.current = null;
			try {
				await send(next.item);
			} catch (reason) {
				if (!nextRef.current) setError(skinErrorText(t, i18n.language, reason));
			}
		}
		isBusyRef.current = false;
		setChosen(null);
	}

	return { chosen, error, choose }
}