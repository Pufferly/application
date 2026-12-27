import { useCallback, useEffect, useRef, useState } from "react";
import { friendsApi } from "@/api/friends.api";
import { useAccount } from "@/renderer/main_window/context/account.context";
import { useLive } from "@/renderer/main_window/context/live.context";
import { FriendLists, FriendsState } from "@/renderer/main_window/interfaces/friends.interface";

interface KnownLists {
	accountId: string;
	lists: FriendLists;
}

export const useFriends = (): FriendsState => {
	const { status } = useLive();
	const accountId = useAccount().profile?.id ?? null;
	const [known, setKnown] = useState<KnownLists | null>(null);
	const requestRef = useRef(0);
	const loadingRef = useRef(0);

	const change = useCallback((next: (lists: FriendLists) => FriendLists) => (
		setKnown(current => current && { ...current, lists: next(current.lists) })
	), []);

	const refresh = useCallback(async () => {
		const request = ++requestRef.current;
		if (!accountId) return;
		loadingRef.current++;
		try {
			const lists = await friendsApi.getLists();
			if (request === requestRef.current) setKnown({ accountId, lists });
		} finally {
			loadingRef.current--;
		}
	}, [accountId]);

	const setHidden = useCallback(async (isHidden: boolean) => {
		change(lists => ({ ...lists, isHidden }));
		try {
			await friendsApi.hide(isHidden);
		} catch (error) {
			change(lists => ({ ...lists, isHidden: !isHidden }));
			throw error;
		}
	}, [change]);

	useEffect(() => {
		if (status === "online") void refresh().catch(() => {});
	}, [refresh, status]);

	useEffect(() => {
		const refreshQuietly = () => void refresh().catch(() => {});
		const listening = [
			friendsApi.onChanged(refreshQuietly),
			friendsApi.onPresence(({ id, isOnline }) => {
				change(lists => ({ ...lists, friends: lists.friends.map(friend => friend.id === id ? { ...friend, isOnline } : friend) }));
				if (loadingRef.current > 0) refreshQuietly();
			})
		];
		return () => listening.forEach(listener => void listener.then(stop => stop()));
	}, [refresh, change]);

	return { lists: known?.accountId === accountId ? known?.lists ?? null : null, refresh, setHidden }
}