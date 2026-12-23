import { useLayoutEffect, useRef, useState } from "react";

export const usePasswordToggle = () => {
	const ref = useRef<HTMLInputElement>(null);
	const caretRef = useRef<[number, number] | null>(null);
	const [isShown, setIsShown] = useState(false);

	useLayoutEffect(() => {
		if (caretRef.current) ref.current?.setSelectionRange(...caretRef.current);
		caretRef.current = null;
	}, [isShown]);

	const toggle = () => {
		const field = ref.current;
		if (field === document.activeElement && field) caretRef.current = [field.selectionStart ?? 0, field.selectionEnd ?? 0];
		setIsShown(!isShown);
	}

	return { ref, isShown, toggle }
}