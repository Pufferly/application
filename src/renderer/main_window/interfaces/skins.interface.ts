import type { SkinModel } from "@pufferly/skin-viewer";

export interface SkinVariant {
	id: string;
	model: SkinModel;
}

export interface GameSkin {
	name: string;
	variants: SkinVariant[];
}

export interface SkinSection {
	title: string | null;
	skins: GameSkin[];
}