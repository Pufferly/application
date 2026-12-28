import { useCallback, useEffect, useRef, useState } from "react";
import { coverOf } from "@/renderer/main_window/utils/cover.util";

export const useCoverChoice = (saved: string | null) => {
	const [image, setImage] = useState(saved);
	const [isPreparing, setIsPreparing] = useState(false);
	const [isBroken, setIsBroken] = useState(false);
	const lastChoiceRef = useRef(0);

	const choose = useCallback(async (file: File) => {
		const choice = ++lastChoiceRef.current;
		setIsPreparing(true);
		const chosen = await coverOf(file).catch(() => null);
		if (choice !== lastChoiceRef.current) return;
		setIsPreparing(false);
		setIsBroken(chosen === null);
		if (chosen) setImage(chosen);
	}, []);

	const remove = () => {
		lastChoiceRef.current++;
		setIsPreparing(false);
		setIsBroken(false);
		setImage(null);
	}

	useEffect(() => {
		const paste = (event: ClipboardEvent) => {
			const file = [...event.clipboardData?.files ?? []].find(({ type }) => type.startsWith("image/"));
			if (!file) return;
			event.preventDefault();
			void choose(file);
		}

		window.addEventListener("paste", paste);
		return () => window.removeEventListener("paste", paste);
	}, [choose]);

	return { image, isPreparing, isBroken, choose, remove }
}