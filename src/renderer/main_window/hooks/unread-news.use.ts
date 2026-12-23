import { useCallback, useEffect, useRef, useState } from "react";
import { newsApi } from "@/api/news.api";
import { useLive } from "@/renderer/main_window/context/live.context";
import { UnreadNews } from "@/renderer/main_window/interfaces/news.interface";

export const useUnreadNewsState = (): UnreadNews => {
	const { status, topics } = useLive();
	const [unread, setUnread] = useState<string[] | null>(null);
	const requestRef = useRef(0);

	const show = useCallback(async (loading: Promise<string[]>) => {
		const request = ++requestRef.current;
		const slugs = await loading.catch(() => null);
		if (slugs && request === requestRef.current) setUnread(slugs);
	}, []);

	const markRead = useCallback((slugs: string[]) => {
		setUnread(known => known && known.filter(slug => !slugs.includes(slug)));
		void show(newsApi.markRead(slugs));
	}, [show]);

	useEffect(() => {
		if (status !== "connecting") void show(newsApi.getUnread());
	}, [show, status, topics.news]);

	return { slugs: unread ?? [], isKnown: unread !== null, markRead }
}