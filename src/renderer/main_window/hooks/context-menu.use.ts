import { KeyboardEvent, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useCloseOutside } from "@/shared/hooks/close-outside.use";
import { rememberFocus } from "@/shared/utils/focus.util";

const EDGE_DISTANCE = 8;

export const useContextMenu = (left: number, top: number, isOpen: boolean, onClose: () => void) => {
	const ref = useRef<HTMLDivElement>(null);
	const returnFocusRef = useRef<(() => void) | null>(null);
	const [place, setPlace] = useState({ left, top });

	const close = useCallback(() => {
		returnFocusRef.current?.();
		onClose();
	}, [onClose]);

	useCloseOutside(ref, isOpen, close);

	useLayoutEffect(() => {
		const menu = ref.current;
		if (!menu) return;
		returnFocusRef.current ??= rememberFocus();
		menu.focus({ preventScroll: true });
		const { clientWidth, clientHeight } = document.documentElement;
		setPlace({
			left: Math.round(Math.max(EDGE_DISTANCE, Math.min(left, clientWidth - menu.offsetWidth - EDGE_DISTANCE))),
			top: Math.round(Math.max(EDGE_DISTANCE, Math.min(top, clientHeight - menu.offsetHeight - EDGE_DISTANCE)))
		});
	}, [left, top]);

	useEffect(() => {
		if (!isOpen) return;
		window.addEventListener("resize", close);
		window.addEventListener("wheel", close, { passive: true });
		return () => {
			window.removeEventListener("resize", close);
			window.removeEventListener("wheel", close);
		}
	}, [isOpen, close]);

	const onKeyDown = (event: KeyboardEvent) => {
		if (event.key === "Escape" || event.key === "Tab") {
			event.preventDefault();
			close();
		}
		const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
		if (!step) return;
		event.preventDefault();
		const items = [...ref.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? []];
		const index = items.indexOf(document.activeElement as HTMLElement);
		items[index === -1 && step < 0 ? items.length - 1 : (index + step + items.length) % items.length]?.focus();
	}

	return { ref, place, close, onKeyDown }
}