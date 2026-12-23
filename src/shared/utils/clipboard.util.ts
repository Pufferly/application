const copyByEvent = (text: string): boolean => {
	let isWritten = false;
	const write = (event: ClipboardEvent) => {
		event.clipboardData?.setData("text/plain", text);
		event.preventDefault();
		isWritten = event.clipboardData !== null;
	}
	document.addEventListener("copy", write);
	document.execCommand("copy");
	document.removeEventListener("copy", write);
	return isWritten;
}

export const copyText = async (text: string): Promise<boolean> => {
	try {
		await navigator.clipboard.writeText(text);
		return true;
	} catch {
		return copyByEvent(text);
	}
}