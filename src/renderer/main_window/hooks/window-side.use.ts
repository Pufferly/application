import { useState } from "react";
import { WINDOW_RANGES } from "@/renderer/main_window/constants/settings.constant";

export type WindowSide = keyof typeof WINDOW_RANGES;

export const useWindowSide = (side: WindowSide, value: number, onChange: (value: number) => void) => {
	const [draft, setDraft] = useState<string | null>(null);
	const { min, max } = WINDOW_RANGES[side];

	const write = (text: string) => {
		const digits = text.replace(/\D/g, "");
		const next = Number(digits);
		setDraft(digits);
		if (next >= min && next <= max) onChange(next);
	}

	const finish = () => {
		if (draft) onChange(Math.min(max, Math.max(min, Number(draft))));
		setDraft(null);
	}

	return { text: draft ?? String(value), write, finish }
}