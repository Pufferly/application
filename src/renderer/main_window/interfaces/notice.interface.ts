export type NoticeKind = "warning" | "error" | "success";

export interface Notice {
	text: string | null;
	kind: NoticeKind;
	action?: { text: string; onPress: () => void };
}