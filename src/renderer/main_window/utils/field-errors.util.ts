import { EMAIL_PATTERN, PASSWORD_RULES } from "@/renderer/main_window/constants/auth.constant";
import { MIN_AGE, NICKNAME_RULES } from "@/renderer/main_window/constants/sign-up.constant";
import { ageOf, isoDateOf } from "@/renderer/main_window/utils/birth-date.util";

const brokenRuleOf = (rules: Record<string, RegExp>, value: string): string | undefined => (
	Object.keys(rules).find(rule => !rules[rule].test(value))
);

export const emailErrorOf = (email: string): string | null => EMAIL_PATTERN.test(email.trim()) ? null : "wrong-email";

export const passwordErrorOf = (password: string): string | null => {
	const rule = brokenRuleOf(PASSWORD_RULES, password);
	return rule ? `password-${rule}` : null;
}

export const nicknameErrorOf = (nickname: string): string | null => {
	const rule = brokenRuleOf(NICKNAME_RULES, nickname.trim());
	return rule ? `nickname-${rule}` : null;
}

export const birthDateErrorOf = (birthDate: string): string | null => {
	const isoDate = isoDateOf(birthDate);
	if (!isoDate) return "wrong-date";
	return ageOf(isoDate) < MIN_AGE ? "too-young" : null;
}