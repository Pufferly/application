export interface ApiError {
	code: string;
	retryAfter?: number;
	attemptsLeft?: number;
	until?: number | null;
	version?: string;
	reason?: string | null;
}