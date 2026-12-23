import { CODE_LENGTH } from "@/shared/constants/verification-code.constant";

export const digitsOf = (text: string): string => text.replace(/\D/g, "").slice(0, CODE_LENGTH);

export const cellsOf = (value: string) => Array.from({ length: CODE_LENGTH }, (_item, index) => ({
	digit: value[index] ?? "",
	isCurrent: index === Math.min(value.length, CODE_LENGTH - 1)
}));

export const keepCaretAtEnd = (input: HTMLInputElement) => {
	const { selectionStart, selectionEnd, value } = input;
	if (selectionStart === selectionEnd && selectionEnd !== value.length) input.setSelectionRange(value.length, value.length);
}