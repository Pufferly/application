import { RefObject, useEffect } from "react";

const FOCUSABLE = "a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])";

export const useFocusTrap = (ref: RefObject<HTMLElement | null>) => {
	useEffect(() => {
		const container = ref.current;
		if (!container) return;
		const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
		container.focus({ preventScroll: true });

		const keepInside = (event: KeyboardEvent) => {
			if (event.key !== "Tab") return;
			const items = [...container.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(item => item.tabIndex >= 0);
			const [first, last] = [items[0], items[items.length - 1]];
			const active = document.activeElement;
			const isOutside = active === container || !container.contains(active);
			if (!isOutside && active !== (event.shiftKey ? first : last)) return;
			event.preventDefault();
			(event.shiftKey ? last : first)?.focus();
		}

		document.addEventListener("keydown", keepInside);
		return () => {
			document.removeEventListener("keydown", keepInside);
			if (previous?.isConnected) previous.focus({ preventScroll: true });
		}
	}, [ref]);
}