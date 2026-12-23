import { useLive } from "@/renderer/main_window/context/live.context";
import { ServiceStatus } from "@/renderer/main_window/interfaces/live.interface";

export const useServiceStatus = (): ServiceStatus | null => {
	const { status, topics: { maintenance } } = useLive();

	if (maintenance?.isOn && status !== "no-connection") return "maintenance";
	return status === "no-connection" || status === "server-unavailable" ? status : null;
}