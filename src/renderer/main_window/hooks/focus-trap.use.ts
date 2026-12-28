import { RefObject, useEffect } from "react";
import { rememberFocus } from "@/shared/utils/focus.util";

const FOCUSABLE = "a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])";

const opened: HTMLElement[] = [];

export const useFocusTrap = (ref: RefObject<HTMLElement | null>, firstRef?: RefObject<HTMLElement | null>) => {
	useEffect(() => {
		const container = ref.current;
		if (!container) return;
		const returnFocus = rememberFocus();
		opened.push(container);
		(firstRef?.current ?? container).focus({ preventScroll: true });

		const keepInside = (event: KeyboardEvent) => {
			if (event.key !== "Tab" || event.defaultPrevented || opened[opened.length - 1] !== container) return;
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
			opened.splice(opened.indexOf(container), 1);
			const isFocusTaken = opened.some(other => other.contains(document.activeElement));
			if (!isFocusTaken) returnFocus();
		}
	}, [ref, firstRef]);
}