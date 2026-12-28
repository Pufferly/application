import { KeyboardEvent, useCallback, useEffect, useRef, useState } from "react";
import { useCloseOutside } from "@/shared/hooks/close-outside.use";
import { useEscape } from "@/shared/hooks/escape.use";

export const useSelect = <T extends string>(options: readonly T[], value: T | null, onChange: (value: T) => void) => {
	const ref = useRef<HTMLDivElement>(null);
	const [isOpen, setIsOpen] = useState(false);
	const [activeIndex, setActiveIndex] = useState(-1);
	const selectedIndex = value === null ? -1 : options.indexOf(value);
	const close = useCallback(() => setIsOpen(false), []);
	useCloseOutside(ref, isOpen, close);
	useEscape(isOpen ? close : undefined, true);

	const showOption = (index: number) => ref.current?.querySelectorAll("[role=option]")[index]?.scrollIntoView({ block: "nearest" });

	useEffect(() => {
		if (isOpen) showOption(selectedIndex);
	}, [isOpen, selectedIndex]);

	const open = () => {
		setActiveIndex(selectedIndex);
		setIsOpen(true);
	}

	const toggle = () => {
		if (isOpen) {
			close();
		} else {
			open();
		}
	}

	const select = (next: T | null) => {
		close();
		if (next !== null && next !== value) onChange(next);
	}

	const moveTo = (index: number) => {
		setActiveIndex(index);
		showOption(index);
	}

	const onKeyDown = (event: KeyboardEvent) => {
		const last = options.length - 1;
		const selectActive = () => select(options[activeIndex] ?? value);
		const opening: Record<string, () => void> = { ArrowDown: open, ArrowUp: open }
		const choosing: Record<string, () => void> = {
			ArrowDown: () => moveTo(Math.min(activeIndex + 1, last)),
			ArrowUp: () => moveTo(Math.max(activeIndex - 1, 0)),
			Home: () => moveTo(0),
			End: () => moveTo(last),
			Enter: selectActive,
			" ": selectActive
		}
		if (isOpen && event.key === "Tab") close();
		const act = (isOpen ? choosing : opening)[event.key];
		if (!act) return;
		event.preventDefault();
		act();
	}

	return { ref, isOpen, activeIndex, setActiveIndex, toggle, select, onKeyDown }
}