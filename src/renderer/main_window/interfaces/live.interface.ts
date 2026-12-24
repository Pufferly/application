import { Links } from "@/renderer/main_window/interfaces/links.interface";
import { Locale } from "@/shared/interfaces/localization.interface";

export type LiveStatus = "connecting" | "online" | "no-connection" | "server-unavailable";

export type ServiceStatus = "maintenance" | "no-connection" | "server-unavailable";

export type Maintenance = { isOn: false } | { isOn: true; until: string | null; messages: Record<Locale, string> }

export interface LiveTopics {
	maintenance: Maintenance;
	switches: Record<string, boolean>;
	links: Links;
	news: string;
	holidays: string;
	releases: string;
	online: number;
}

export interface LiveState {
	status: LiveStatus;
	topics: Partial<LiveTopics>;
}