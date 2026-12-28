import type { SkinArmsFit, SkinModel } from "@pufferly/skin-viewer";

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

export interface OwnSkin {
	id: string;
	hash: string;
	textureId: string | null;
	model: SkinModel;
	image: string;
}

export interface OwnSkins {
	limit: number;
	skins: OwnSkin[];
}

export interface WearableSkin extends SkinVariant {
	url: string;
	ownId: string | null;
}

export interface SkinFile {
	key: string;
	url: string;
	fit: SkinArmsFit;
}