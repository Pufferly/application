export interface ApiError {
	code: string;
	retryAfter?: number;
	attemptsLeft?: number;
	until?: number | null;
	reason?: string | null;
}