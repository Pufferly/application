import { useTranslation } from "react-i18next";
import { useLive } from "@/renderer/main_window/context/live.context";

export const useOfflineReason = (): string | undefined => {
	const { t } = useTranslation();
	const { status } = useLive();

	if (status === "no-connection") return t("home.no-connection");
	return status === "server-unavailable" ? t("home.no-server") : undefined;
}