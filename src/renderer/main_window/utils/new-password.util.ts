import { PASSWORD_RULES } from "@/renderer/main_window/constants/auth.constant";

export type PasswordRule = keyof typeof PASSWORD_RULES;

export const brokenRuleOf = (password: string): PasswordRule | null => (
	(Object.keys(PASSWORD_RULES) as PasswordRule[]).find(rule => !PASSWORD_RULES[rule].test(password)) ?? null
);