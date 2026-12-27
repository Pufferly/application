import { invoke } from "@tauri-apps/api/core";
import { FoundPlayer, FriendChange, FriendLists } from "@/renderer/main_window/interfaces/friends.interface";

export const friendsApi = {
	getLists: () => invoke<FriendLists>("get_friends"),
	find: (name: string) => invoke<FoundPlayer[]>("find_players", { name }),
	change: (id: string, change: FriendChange) => invoke<void>("change_friends", { id, change })
}