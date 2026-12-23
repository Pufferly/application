import { useTranslation } from "react-i18next";
import { useLive } from "@/renderer/main_window/context/live.context";
import { useMaintenanceText } from "@/renderer/main_window/hooks/maintenance-text.use";
import { useServiceStatus } from "@/renderer/main_window/hooks/service-status.use";

interface ServiceNotice {
	notice: string | null;
	isOffline: boolean;
}

export const useServiceNotice = (): ServiceNotice => {
	const { t } = useTranslation();
	const { status } = useLive();
	const serviceStatus = useServiceStatus();
	const maintenanceText = useMaintenanceText();
	const isOffline = status === "no-connection" || status === "server-unavailable";

	if (serviceStatus === "maintenance") return { notice: maintenanceText, isOffline }
	return { notice: serviceStatus && t(`service.${serviceStatus}`), isOffline }
}