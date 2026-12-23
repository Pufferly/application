import { TextBlock, TextPart } from "@/renderer/main_window/interfaces/rich-text.interface";

const PART = /\*\*(.+?)\*\*|\[([^\]\n]+)\]\(((?:https:\/\/|mailto:)[^)\s]+)\)/g;
const HEADING = "## ";
const ITEM = "- ";

const plain = (text: string): TextPart => ({ text, isBold: false, link: null });

export const partsOf = (line: string): TextPart[] => {
	const parts: TextPart[] = [];
	let end = 0;
	for (const { 0: source, 1: bold, 2: name, 3: link, index } of line.matchAll(PART)) {
		parts.push(plain(line.slice(end, index)), bold ? { text: bold, isBold: true, link: null } : { text: name, isBold: false, link });
		end = index + source.length;
	}
	return [...parts, plain(line.slice(end))].filter(({ text }) => text);
}

export const blocksOf = (text: string): TextBlock[] => {
	const blocks: TextBlock[] = [];
	let isContinued = false;
	for (const line of text.split("\n").map(item => item.trim())) {
		const last = blocks.at(-1);
		if (line.startsWith(HEADING)) {
			blocks.push({ type: "heading", parts: partsOf(line.slice(HEADING.length)) });
		} else if (line.startsWith(ITEM)) {
			const item = partsOf(line.slice(ITEM.length));
			if (last?.type === "list") {
				last.items.push(item);
			} else {
				blocks.push({ type: "list", items: [item] });
			}
		} else if (line && isContinued && last?.type === "paragraph") {
			last.parts.push(plain(" "), ...partsOf(line));
		} else if (line) {
			blocks.push({ type: "paragraph", parts: partsOf(line) });
		}
		isContinued = line !== "";
	}
	return blocks;
}