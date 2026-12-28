export type GameFailure = "no-connection" | "download-failed" | "version-unavailable" | "java-unavailable" | "loader-failed" | "pack-broken" | "microsoft-sign-in" | "minecraft-not-owned" | "not-saved" | "not-started" | "crashed";

export type GameActivity =
	| { kind: "preparing" | "installing" | "launching" | "running" | "stopping" }
	| { kind: "downloading"; done: number; total: number }
	| { kind: "failed"; code: GameFailure }

export type GameActivities = Record<string, GameActivity>;