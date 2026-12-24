const CODE_COLOR = /var\(\s*--([a-z][a-z0-9-]*)\s*,\s*(#[0-9a-f]{6}|#[0-9a-f]{3})\s*\)/gi;
const NAMESPACE = "xmlns=\"http://www.w3.org/2000/svg\"";

export const withColors = (code: string, colors: Record<string, string> | null | undefined): string => (
	code.replace(CODE_COLOR, (_match, name: string, usual: string) => colors?.[name] ?? usual)
);

export const ownCapImage = (code: string, colors: Record<string, string> | null | undefined): string => {
	const image = withColors(code.trim(), colors);
	return image.includes("xmlns=") ? image : image.replace("<svg", `<svg ${NAMESPACE}`);
}