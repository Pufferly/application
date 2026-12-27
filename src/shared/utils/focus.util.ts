export const rememberFocus = () => {
	const element = document.activeElement instanceof HTMLElement ? document.activeElement : null;
	const isVisible = element?.matches(":focus-visible") ?? false;

	return () => {
		if (!element?.isConnected) return;
		element.focus({ preventScroll: true });
		if (!isVisible) element.blur();
	}
}