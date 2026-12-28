import { RefObject, useEffect } from "react";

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
			event.preventDefault();
			event.stopPropagation();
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