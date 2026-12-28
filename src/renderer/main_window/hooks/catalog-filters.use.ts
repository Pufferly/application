import { useState } from "react";
import { ALL_PACKS } from "@/renderer/main_window/constants/catalog.constant";
import { CatalogFilters } from "@/renderer/main_window/interfaces/catalog.interface";

let chosen = ALL_PACKS;

export const useCatalogFilters = () => {
	const [filters, setFilters] = useState(chosen);

	const choose = (next: CatalogFilters) => {
		chosen = next;
		setFilters(next);
	}

	return { filters, choose }
}