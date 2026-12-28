import { useEffect, useState } from "react";
import { useLocation } from "react-router";
import { catalogApi } from "@/api/catalog.api";
import { useLive } from "@/renderer/main_window/context/live.context";
import { PopularPack, PopularPacks } from "@/renderer/main_window/interfaces/catalog.interface";
import { packsAt, turnOf } from "@/renderer/main_window/utils/pack-turn.util";

let loaded: PopularPacks | null = null;
let pending: Promise<PopularPack[]> | null = null;

const load = () => {
	pending ??= catalogApi.getPopularPacks()
		.then(answer => {
			loaded = answer;
			return answer.packs;
		})
		.catch(() => loaded?.packs ?? [])
		.finally(() => {
			pending = null;
		});
	return pending;
}

export const usePopularPacks = (): PopularPack[] | null => {
	const { status } = useLive();
	const { key } = useLocation();
	const [turn] = useState(() => turnOf(key));
	const [packs, setPacks] = useState(loaded?.packs ?? null);

	useEffect(() => {
		if (loaded?.isFresh) return;
		let isActive = true;
		void load().then(answer => {
			if (isActive) setPacks(answer);
		});
		return () => {
			isActive = false;
		}
	}, [status]);

	return packs && packsAt(packs, turn);
}