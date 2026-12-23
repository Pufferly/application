import { KeyboardEvent, useCallback, useRef, useState } from "react";
import { useCloseOutside } from "@/shared/hooks/close-outside.use";

export const useAccountMenu = () => {
	const ref = useRef<HTMLDivElement>(null);
	const controlRef = useRef<HTMLButtonElement>(null);
	const [isOpen, setIsOpen] = useState(false);
	const close = useCallback(() => setIsOpen(false), []);
	useCloseOutside(ref, isOpen, close);

	const move = (step: number) => {
		const items = [...ref.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? []];
		const index = items.indexOf(document.activeElement as HTMLElement);
		const next = index === -1 && step < 0 ? items.length - 1 : (index + step + items.length) % items.length;
		items[next]?.focus();
	}

	const onKeyDown = (event: KeyboardEvent) => {
		if (event.key === "Tab") close();
		const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
		if (step) {
			event.preventDefault();
			setIsOpen(true);
			requestAnimationFrame(() => move(step));
		}
		if (event.key === "Escape" && isOpen) {
			event.preventDefault();
			close();
			controlRef.current?.focus();
		}
	}

	return { ref, controlRef, isOpen, toggle: () => setIsOpen(!isOpen), onKeyDown }
}