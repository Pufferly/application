export interface ApiError {
	code: string;
	retryAfter?: number;
	attemptsLeft?: number;
	until?: number | null;
	version?: string;
	email?: string;
	reason?: string | null;
}