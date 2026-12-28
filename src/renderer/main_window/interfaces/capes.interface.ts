export interface Cape {
	id: string;
	name?: string | null;
	image: string;
	isWorn: boolean;
}

export interface Capes {
	limit: number | null;
	capes: Cape[];
}