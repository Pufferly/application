import { FocusEvent, PointerEvent, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { SHOW_DELAY } from "@/shared/constants/tooltip.constant";
import { TooltipPosition } from "@/shared/interfaces/tooltip.interface";
import { positionOf } from "@/shared/utils/tooltip.util";

let hideShown: (() => void) | null = null;

export const useTooltip = (text: string) => {
	const anchorRef = useRef<HTMLSpanElement>(null);
	const tooltipRef = useRef<HTMLDivElement>(null);
	const timerRef = useRef<number>(undefined);
	const [isShown, setIsShown] = useState(false);
	const [position, setPosition] = useState<TooltipPosition | null>(null);

	const hide = useCallback(() => {
		window.clearTimeout(timerRef.current);
		if (hideShown === hide) hideShown = null;
		setIsShown(false);
		setPosition(null);
	}, []);

	const show = useCallback(() => {
		window.clearTimeout(timerRef.current);
		if (hideShown !== hide) hideShown?.();
		hideShown = hide;
		setIsShown(true);
	}, [hide]);

	useEffect(() => hide, [hide]);

	useEffect(() => {
		if (!isShown) return;
		const hideOnEscape = (event: KeyboardEvent) => {
			if (event.key === "Escape") hide();
		}
		window.addEventListener("keydown", hideOnEscape);
		window.addEventListener("resize", hide);
		window.addEventListener("scroll", hide, { capture: true, passive: true });
		return () => {
			window.removeEventListener("keydown", hideOnEscape);
			window.removeEventListener("resize", hide);
			window.removeEventListener("scroll", hide, { capture: true });
		}
	}, [isShown, hide]);

	useLayoutEffect(() => {
		if (!isShown || !anchorRef.current || !tooltipRef.current) return;
		setPosition(positionOf(anchorRef.current.getBoundingClientRect(), tooltipRef.current));
	}, [isShown, text]);

	const anchorProps = {
		onPointerEnter: (event: PointerEvent) => {
			if (event.pointerType !== "mouse") return;
			window.clearTimeout(timerRef.current);
			timerRef.current = window.setTimeout(show, SHOW_DELAY);
		},
		onPointerLeave: hide,
		onPointerDown: (event: PointerEvent) => {
			if (!(event.target as Element).closest("[aria-disabled='true']")) hide();
		},
		onFocus: (event: FocusEvent) => {
			if (event.target.matches(":focus-visible")) show();
		},
		onBlur: hide
	}

	return { anchorRef, tooltipRef, isShown, position, anchorProps }
}