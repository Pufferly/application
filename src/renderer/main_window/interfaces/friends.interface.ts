export type FriendsTab = "friends" | "requests" | "blocked";
export type Relation = "none" | "friend" | "incoming" | "sent" | "blocked";
export type FriendChange = "request" | "accept" | "remove-request" | "remove" | "block" | "unblock";

export interface Player {
	id: string;
	name: string;
	account: "microsoft" | "pufferly";
	skinUrl: string | null;
}

export interface FoundPlayer extends Player {
	relation: Relation;
}

export interface FriendLists {
	friends: Player[];
	incoming: Player[];
	sent: Player[];
	blocked: Player[];
}

export interface FriendsState {
	lists: FriendLists | null;
	refresh: () => Promise<void>;
}

export interface FriendMenu {
	player: Player;
	left: number;
	top: number;
}

export interface FriendConfirm {
	player: Player;
	change: "remove" | "block";
}