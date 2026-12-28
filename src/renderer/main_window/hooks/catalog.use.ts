import { useCallback, useEffect, useRef, useState } from "react";
import { catalogApi } from "@/api/catalog.api";
import { useLive } from "@/renderer/main_window/context/live.context";
import { CatalogFilters, CatalogPack } from "@/renderer/main_window/interfaces/catalog.interface";

const TYPING_PAUSE = 300;

interface Found {
	packs: CatalogPack[];
	hasMore: boolean;
	pages: number;
}

interface Shown {
	key: string;
	found: Found | null;
	status: "loading" | "ready" | "failed";
}

const NOTHING: Found = { packs: [], hasMore: false, pages: 0 }
const loaded = new Map<string, Found>();

const keyOf = (filters: CatalogFilters): string => JSON.stringify({ ...filters, text: filters.text.trim() });

const known = (key: string): Shown => {
	const found = loaded.get(key) ?? null;
	return { key, found, status: found ? "ready" : "loading" }
}

const add = (found: Found, packs: CatalogPack[], hasMore: boolean): Found => {
	const slugs = new Set(found.packs.map(({ slug }) => slug));
	return { packs: [...found.packs, ...packs.filter(({ slug }) => !slugs.has(slug))], hasMore, pages: found.pages + 1 }
}

export const useCatalog = (filters: CatalogFilters) => {
	const { status: liveStatus } = useLive();
	const wantedKey = keyOf(filters);
	const [key, setKey] = useState(wantedKey);
	const [shown, setShown] = useState(() => known(key));
	const requestRef = useRef(0);
	const current = shown.key === key ? shown : known(key);

	useEffect(() => {
		const timer = window.setTimeout(() => setKey(wantedKey), TYPING_PAUSE);
		return () => window.clearTimeout(timer);
	}, [wantedKey]);

	const load = useCallback(async () => {
		const request = ++requestRef.current;
		const before = loaded.get(key) ?? NOTHING;
		const found = before.pages > 0 ? before : null;
		setShown({ key, found, status: "loading" });
		try {
			const { packs, hasMore } = await catalogApi.searchPacks({ ...JSON.parse(key) as CatalogFilters, page: before.pages });
			const next = add(before, packs, hasMore);
			if (request !== requestRef.current) return;
			loaded.set(key, next);
			setShown({ key, found: next, status: "ready" });
		} catch {
			if (request === requestRef.current) setShown({ key, found, status: "failed" });
		}
	}, [key]);

	useEffect(() => {
		if (!loaded.has(key)) void load();
		return () => {
			requestRef.current++;
		}
	}, [key, load, liveStatus]);

	return {
		packs: current.found?.packs ?? [],
		hasMore: current.found?.hasMore ?? false,
		status: current.status,
		load: () => void load()
	}
}