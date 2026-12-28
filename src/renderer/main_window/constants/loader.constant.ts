export const LOADERS = ["vanilla", "fabric", "forge", "neoforge", "quilt"] as const;
export const LOADER_NAMES = {
	vanilla: "Vanilla",
	fabric: "Fabric",
	forge: "Forge",
	neoforge: "NeoForge",
	quilt: "Quilt"
} as const;
export const LOADER_CHIPS = LOADERS.map(name => ({ name, text: LOADER_NAMES[name], color: `var(--base-color-loader-${name})` }));