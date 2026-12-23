export interface TextPart {
	text: string;
	isBold: boolean;
	link: string | null;
}

export type TextBlock = { type: "heading" | "paragraph"; parts: TextPart[] } | { type: "list"; items: TextPart[][] }