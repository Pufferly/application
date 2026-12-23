import { useTranslation } from "react-i18next";
import { useLive } from "@/renderer/main_window/context/live.context";
import { useServiceStatus } from "@/renderer/main_window/hooks/service-status.use";
import { endTimeOf } from "@/renderer/main_window/utils/end-time.util";
import { Locale } from "@/shared/interfaces/localization.interface";

export const useMaintenanceText = (): string | null => {
	const { t, i18n } = useTranslation();
	const { topics: { maintenance } } = useLive();
	const serviceStatus = useServiceStatus();
	const locale = i18n.language as Locale;

	if (serviceStatus !== "maintenance" || !maintenance?.isOn) return null;
	const { until, messages } = maintenance;
	const end = until && endTimeOf(new Date(until), new Date(), locale);
	return end ? `${messages[locale]} ${t(`service.maintenance.${end.kind}`, { time: end.time })}` : messages[locale];
}