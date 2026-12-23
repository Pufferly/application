import { useTranslation } from "react-i18next";
import { useLive } from "@/renderer/main_window/context/live.context";
import { endTimeOf } from "@/renderer/main_window/utils/end-time.util";
import { Locale } from "@/shared/interfaces/localization.interface";

interface ServiceNotice {
	notice: string | null;
	isOffline: boolean;
}

export const useServiceNotice = (): ServiceNotice => {
	const { t, i18n } = useTranslation();
	const { status, topics: { maintenance } } = useLive();
	const locale = i18n.language as Locale;
	const isOffline = status === "no-connection" || status === "server-unavailable";

	if (maintenance?.isOn && status !== "no-connection") {
		const { until, messages } = maintenance;
		const end = until && endTimeOf(new Date(until), new Date(), locale);
		return { notice: end ? `${messages[locale]} ${t(`service.maintenance.${end.kind}`, { time: end.time })}` : messages[locale], isOffline }
	}
	return { notice: isOffline ? t(`service.${status}`) : null, isOffline }
}