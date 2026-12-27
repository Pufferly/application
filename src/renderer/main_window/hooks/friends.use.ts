import { useCallback, useEffect, useRef, useState } from "react";
import { friendsApi } from "@/api/friends.api";
import { useAccount } from "@/renderer/main_window/context/account.context";
import { useLive } from "@/renderer/main_window/context/live.context";
import { FriendLists, FriendsState } from "@/renderer/main_window/interfaces/friends.interface";

export const useFriends = (): FriendsState => {
	const { status } = useLive();
	const accountId = useAccount().profile?.id ?? null;
	const [known, setKnown] = useState<{ accountId: string; lists: FriendLists } | null>(null);
	const requestRef = useRef(0);

	const refresh = useCallback(async () => {
		const request = ++requestRef.current;
		if (!accountId) return;
		const lists = await friendsApi.getLists();
		if (request === requestRef.current) setKnown({ accountId, lists });
	}, [accountId]);

	useEffect(() => {
		if (status === "online") void refresh().catch(() => {});
	}, [refresh, status]);

	useEffect(() => {
		const listening = friendsApi.onChanged(() => void refresh().catch(() => {}));
		return () => void listening.then(stop => stop());
	}, [refresh]);

	return { lists: known?.accountId === accountId ? known?.lists ?? null : null, refresh }
}