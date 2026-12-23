import { COPY_EVENTS, EDITABLE, EDITING_KEYS, FUNCTION_KEY, HISTORY_BUTTONS, HISTORY_KEYS, RELOAD_KEY, SYSTEM_KEYS } from "@/shared/constants/browser-defaults.constant";

const isEditable = (target: EventTarget | null): boolean => {
	const element = target instanceof Node && !(target instanceof Element) ? target.parentElement : target;
	return element instanceof Element && element.closest(EDITABLE) !== null;
}

const isReload = ({ code, ctrlKey, metaKey, altKey, shiftKey }: KeyboardEvent): boolean => (
	code === RELOAD_KEY && (ctrlKey || metaKey) && !altKey && !shiftKey
);

const isBrowserShortcut = ({ code, key, ctrlKey, metaKey, altKey, shiftKey, target }: KeyboardEvent): boolean => {
	if (FUNCTION_KEY.test(code)) return !altKey;
	if (altKey) return !ctrlKey && HISTORY_KEYS.includes(code);
	if ((!ctrlKey && !metaKey) || [...key].length !== 1) return false;
	if (metaKey && SYSTEM_KEYS.includes(code)) return false;
	if (!isEditable(target)) return true;
	return shiftKey ? code !== "KeyZ" : !EDITING_KEYS.includes(code);
}

const stop = (event: Event) => event.preventDefault();

const stopHistoryButton = (event: MouseEvent) => {
	if (HISTORY_BUTTONS.includes(event.button)) event.preventDefault();
}

const stopShortcut = (event: KeyboardEvent) => {
	if (isReload(event)) {
		event.preventDefault();
		if (!event.repeat) window.location.reload();
	} else if (isBrowserShortcut(event)) {
		event.preventDefault();
	}
}

const stopZoom = (event: WheelEvent) => {
	if (event.ctrlKey) event.preventDefault();
}

const stopCopying = (event: Event) => {
	if (!isEditable(event.target)) event.preventDefault();
}

export const blockBrowserDefaults = () => {
	window.addEventListener("contextmenu", stop);
	window.addEventListener("keydown", stopShortcut);
	window.addEventListener("mousedown", stopHistoryButton);
	window.addEventListener("mouseup", stopHistoryButton);
	window.addEventListener("wheel", stopZoom, { passive: false });
	COPY_EVENTS.forEach(name => window.addEventListener(name, stopCopying));
}