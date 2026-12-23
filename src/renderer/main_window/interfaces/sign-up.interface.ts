export interface SignUpDraft {
	email: string;
	nickname: string;
	birthDate: string;
}

export interface SignUpValues extends SignUpDraft {
	password: string;
}

export interface NewAccount extends SignUpValues {
	locale: string;
	termsVersion: string;
}

export type SignUpField = keyof SignUpValues;
export type SignUpErrors = Partial<Record<SignUpField, string | null>>;