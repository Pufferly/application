import { useState } from "react";

const SEEN_KEY = "terms-notice";

export const useTermsNotice = (version?: string) => {
	const [seen, setSeen] = useState(() => localStorage.getItem(SEEN_KEY));

	const markSeen = () => {
		if (!version) return;
		localStorage.setItem(SEEN_KEY, version);
		setSeen(version);
	}

	return { isSeen: seen === version, markSeen }
}