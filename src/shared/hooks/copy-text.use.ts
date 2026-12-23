import { useEffect, useState } from "react";
import { copyText } from "@/shared/utils/clipboard.util";

const COPIED_TIME = 2000;

export const useCopyText = (text: string) => {
	const [copiedAt, setCopiedAt] = useState<number | null>(null);

	useEffect(() => {
		if (copiedAt === null) return;
		const timer = window.setTimeout(() => setCopiedAt(null), COPIED_TIME);
		return () => window.clearTimeout(timer);
	}, [copiedAt]);

	const copy = async () => {
		if (await copyText(text)) setCopiedAt(Date.now());
	}

	return { isCopied: copiedAt !== null, copy }
}