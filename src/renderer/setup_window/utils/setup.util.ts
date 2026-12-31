import { SetupFailure } from "@/renderer/setup_window/interfaces/setup.interface";

export const diskOf = (folder: string): string => folder.slice(0, 2);

export const failureOf = (problem: unknown): SetupFailure => (
	typeof problem === "object" && problem !== null && "code" in problem ? problem as SetupFailure : { code: "not-installed", details: String(problem) }
);