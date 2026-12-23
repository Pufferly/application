export interface Profile {
	id: string;
	nickname: string | null;
	minecraftName: string | null;
}

export interface AccountState {
	isKnown: boolean;
	profile: Profile | null;
}