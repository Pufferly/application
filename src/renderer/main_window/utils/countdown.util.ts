export const secondsLeft = (until: number): number => Math.max(0, Math.ceil((until - Date.now()) / 1000));
export const secondsAfter = (seconds: number): number => Date.now() + seconds * 1000;
export const countdownOf = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;