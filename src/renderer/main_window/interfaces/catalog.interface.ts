export interface PopularPack {
	slug: string;
	url: string;
	title: string;
	description: string;
	image: string | null;
	isIcon: boolean;
	loader: string | null;
	minecraftVersion: string | null;
}

export interface PopularPacks {
	packs: PopularPack[];
	isFresh: boolean;
}