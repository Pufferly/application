import { RefObject, useEffect } from "react";

export const useCloseOutside = (ref: RefObject<HTMLElement | null>, isOpen: boolean, close: () => void) => {
	useEffect(() => {
		if (!isOpen) return;
		const isInside = (event: MouseEvent) => event.target instanceof Node && ref.current?.contains(event.target);
		const closeOnClick = (event: MouseEvent) => {
			if (isInside(event)) return;
			event.preventDefault();
			event.stopPropagation();
			close();
		}
		const closeOnMenu = (event: MouseEvent) => {
			if (!isInside(event)) close();
		}
		document.addEventListener("click", closeOnClick, true);
		document.addEventListener("contextmenu", closeOnMenu, true);
		return () => {
			document.removeEventListener("click", closeOnClick, true);
			document.removeEventListener("contextmenu", closeOnMenu, true);
		}
	}, [ref, isOpen, close]);
}