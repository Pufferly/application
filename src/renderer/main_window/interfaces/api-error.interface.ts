export interface ApiError {
	code: string;
	retryAfter?: number;
	until?: number | null;
	reason?: string | null;
}