export const RESEND_DELAY = 60;
export const EMAIL_LENGTH = 254;
export const NEW_PASSWORD_LENGTH = 64;
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const PASSWORD_RULES = {
	length: /^.{8,64}$/s,
	letter: /[A-Za-z]/,
	digit: /\d/,
	special: /[^A-Za-z0-9]/
} as const;