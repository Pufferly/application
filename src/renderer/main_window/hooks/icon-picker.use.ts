import { KeyboardEvent, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { itemIconsApi } from "@/api/item-icons.api";
import { COLUMNS, GRID_HEIGHT, SPARE_ROWS, STEP, TALLEST_PICKER } from "@/renderer/main_window/constants/icon-picker.constant";
import { useRequest } from "@/renderer/main_window/hooks/request.use";
import { prepareItemIcons } from "@/renderer/main_window/utils/item-icon/item-icon.util";
import { useCloseOutside } from "@/shared/hooks/close-outside.use";
import { useEscape } from "@/shared/hooks/escape.use";
import { opensUp } from "@/shared/utils/menu-side.util";
import { toWholePixel } from "@/shared/utils/whole-pixel.util";

export const useIconPicker = (onSelect: (icon: string) => void) => {
	const { i18n } = useTranslation();
	const ref = useRef<HTMLDivElement>(null);
	const gridRef = useRef<HTMLDivElement>(null);
	const triggerRef = useRef<HTMLButtonElement>(null);
	const isMovingRef = useRef(false);
	const [isOpen, setIsOpen] = useState(false);
	const [isUp, setIsUp] = useState(false);
	const [place, setPlace] = useState({});
	const [query, setQuery] = useState("");
	const [scrollTop, setScrollTop] = useState(0);
	const [activeIndex, setActiveIndex] = useState(0);
	const items = useRequest(i18n.language, itemIconsApi.getItems);
	const close = useCallback(() => setIsOpen(false), []);

	const closeToTrigger = useCallback(() => {
		close();
		triggerRef.current?.focus({ preventScroll: true });
	}, [close]);

	useCloseOutside(ref, isOpen, close);
	useEscape(isOpen ? closeToTrigger : undefined, true);

	useEffect(() => {
		if (items.value) prepareItemIcons(items.value.map(({ id }) => id));
	}, [items.value]);

	const found = useMemo(() => {
		const words = query.trim().toLowerCase();
		return items.value?.filter(({ id, name }) => name.toLowerCase().includes(words) || id.replaceAll("_", " ").includes(words)) ?? [];
	}, [items.value, query]);

	const firstRow = Math.max(0, Math.floor(scrollTop / STEP) - SPARE_ROWS);
	const lastRow = Math.ceil((scrollTop + GRID_HEIGHT) / STEP) + SPARE_ROWS;
	const shown = found.slice(firstRow * COLUMNS, lastRow * COLUMNS).map((item, index) => ({ ...item, index: firstRow * COLUMNS + index }));

	useLayoutEffect(() => {
		if (!isMovingRef.current) return;
		isMovingRef.current = false;
		gridRef.current?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`)?.focus({ preventScroll: true });
	}, [activeIndex]);

	const resetGrid = () => {
		setActiveIndex(0);
		setScrollTop(0);
		if (gridRef.current) gridRef.current.scrollTop = 0;
	}

	const toggle = () => {
		if (isOpen) {
			close();
			return;
		}
		const rect = ref.current?.getBoundingClientRect();
		const isNextUp = opensUp(ref.current, TALLEST_PICKER);
		setIsUp(isNextUp);
		setPlace(rect ? {
			marginLeft: toWholePixel(rect.left),
			[isNextUp ? "marginBottom" : "marginTop"]: isNextUp ? -toWholePixel(rect.top) : toWholePixel(rect.bottom)
		} : {});
		setQuery("");
		resetGrid();
		setIsOpen(true);
	}

	const search = (next: string) => {
		setQuery(next);
		resetGrid();
	}

	const select = (icon: string) => {
		onSelect(icon);
		closeToTrigger();
	}

	const onKeyDown = (event: KeyboardEvent) => {
		const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: COLUMNS, ArrowUp: -COLUMNS, Home: -found.length, End: found.length }[event.key];
		const grid = gridRef.current;
		if (!step || !grid) return;
		event.preventDefault();
		const next = Math.min(Math.max(activeIndex + step, 0), found.length - 1);
		const top = Math.floor(next / COLUMNS) * STEP;
		grid.scrollTop = Math.min(top, Math.max(grid.scrollTop, top + STEP - GRID_HEIGHT));
		isMovingRef.current = next !== activeIndex;
		setScrollTop(grid.scrollTop);
		setActiveIndex(next);
	}

	return {
		ref, gridRef, triggerRef, isOpen, isUp, place, query, items, found, shown, activeIndex, height: Math.ceil(found.length / COLUMNS) * STEP,
		close, toggle, search, select, setActiveIndex, setScrollTop, onKeyDown
	}
}