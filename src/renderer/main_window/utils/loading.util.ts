import background from "@/assets/media/background.webp";

const SHORTEST_LOADING = 400;

const loadBackground = () => new Promise<void>(resolve => {
	const image = new Image();
	image.onload = () => resolve();
	image.onerror = () => resolve();
	image.src = background;
});

const waitShortest = () => new Promise<void>(resolve => {
	window.setTimeout(resolve, SHORTEST_LOADING - performance.now());
});

export const loadWindow = async () => {
	await Promise.all([loadBackground(), waitShortest()]);
}

export const hideLoading = () => {
	document.documentElement.dataset.loading = "off";
}