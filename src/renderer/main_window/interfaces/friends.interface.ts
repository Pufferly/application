import { Role } from "@/renderer/main_window/interfaces/account.interface";

export type FriendsTab = "friends" | "requests" | "blocked";
export type Relation = "none" | "friend" | "incoming" | "sent" | "blocked";
export type FriendChange = "request" | "accept" | "remove-request" | "remove" | "block" | "unblock";

export interface Player {
	id: string;
	name: string;
	account: "microsoft" | "pufferly";
	skinUrl: string | null;
	role: Role | null;
}

export interface Friend extends Player {
	isOnline: boolean;
}

export interface Presence {
	id: string;
	isOnline: boolean;
}

export interface FoundPlayer extends Player {
	relation: Relation;
}

export interface FriendLists {
	isHidden: boolean;
	friends: Friend[];
	incoming: Player[];
	sent: Player[];
	blocked: Player[];
}

export interface FriendsState {
	lists: FriendLists | null;
	refresh: () => Promise<void>;
	setHidden: (isHidden: boolean) => Promise<void>;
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