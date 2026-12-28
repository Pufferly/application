type PlayTimeKind = "moment" | "minutes" | "hours" | "hours-and-minutes";

interface PlayTime {
	kind: PlayTimeKind;
	hours: number;
	minutes: number;
}

const kindOf = (hours: number, minutes: number): PlayTimeKind => {
	if (hours === 0) return minutes === 0 ? "moment" : "minutes";
	return minutes === 0 ? "hours" : "hours-and-minutes";
}

export const playTimeOf = (seconds: number): PlayTime => {
	const hours = Math.floor(seconds / 3600);
	const minutes = Math.floor(seconds % 3600 / 60);
	return { kind: kindOf(hours, minutes), hours, minutes }
}