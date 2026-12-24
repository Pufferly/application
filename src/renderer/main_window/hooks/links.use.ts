import { useEffect, useState } from "react";
import { linksApi } from "@/api/links.api";
import { useLive } from "@/renderer/main_window/context/live.context";
import { Links } from "@/renderer/main_window/interfaces/links.interface";

let known: Links | null = null;

export const useLinks = (): Links | null => {
	const { topics } = useLive();
	const [links, setLinks] = useState(known);

	useEffect(() => {
		let isActive = true;
		void linksApi.get().then(answer => {
			known = answer;
			if (isActive) setLinks(answer);
		});
		return () => {
			isActive = false;
		}
	}, [topics.links]);

	return links;
}