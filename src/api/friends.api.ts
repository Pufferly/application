import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { FoundPlayer, FriendChange, FriendLists, Presence } from "@/renderer/main_window/interfaces/friends.interface";

export const friendsApi = {
	getLists: () => invoke<FriendLists>("get_friends"),
	find: (name: string) => invoke<FoundPlayer[]>("find_players", { name }),
	change: (id: string, change: FriendChange) => invoke<void>("change_friends", { id, change }),
	hide: (isHidden: boolean) => invoke<void>("hide_presence", { isHidden }),
	onChanged: (callback: () => void) => listen("friends:changed", callback),
	onPresence: (callback: (presence: Presence) => void) => listen<Presence>("friends:presence", ({ payload }) => callback(payload))
}