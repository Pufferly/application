export interface ApiError {
	code: string;
	retryAfter?: number;
	attemptsLeft?: number;
	until?: number | null;
	version?: string;
	email?: string;
	name?: string;
	restoreToken?: string;
	reason?: string | null;
}