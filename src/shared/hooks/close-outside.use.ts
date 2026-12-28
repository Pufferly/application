import { RefObject, useEffect } from "react";

const MENU_CONTROL = "[aria-haspopup]:not([aria-disabled=true])";

const opensMenu = ({ target }: MouseEvent): boolean => target instanceof Element && target.closest(MENU_CONTROL) !== null;

export const useCloseOutside = (ref: RefObject<HTMLElement | null>, isOpen: boolean, close: () => void) => {
	useEffect(() => {
		if (!isOpen) return;
		const isInside = (event: MouseEvent) => event.target instanceof Node && ref.current?.contains(event.target);
		let isPressedInside = false;
		const rememberPress = (event: MouseEvent) => {
			isPressedInside = Boolean(isInside(event));
		}
		const closeOnClick = (event: MouseEvent) => {
			if (isPressedInside || isInside(event)) return;
			if (!opensMenu(event)) {
				event.preventDefault();
				event.stopPropagation();
			}
			close();
		}
		const closeOnMenu = (event: MouseEvent) => {
			if (!isInside(event)) close();
		}
		document.addEventListener("mousedown", rememberPress, true);
		document.addEventListener("click", closeOnClick, true);
		document.addEventListener("contextmenu", closeOnMenu, true);
		return () => {
			document.removeEventListener("mousedown", rememberPress, true);
			document.removeEventListener("click", closeOnClick, true);
			document.removeEventListener("contextmenu", closeOnMenu, true);
		}
	}, [ref, isOpen, close]);
}