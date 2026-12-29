import { PopularPack } from "@/renderer/main_window/interfaces/catalog.interface";

const SHOWN = 3;
const FIRST_TURNS = 8;

let turn = Math.floor(Math.random() * FIRST_TURNS);
let lastVisit: string | null = null;

export const turnOf = (visit: string): number => {
	if (lastVisit !== null && visit !== lastVisit) turn++;
	lastVisit = visit;
	return turn;
}

export const packsAt = (packs: PopularPack[], turn: number): PopularPack[] => {
	const start = turn % Math.max(1, Math.floor(packs.length / SHOWN)) * SHOWN;
	return packs.slice(start, start + SHOWN);
}