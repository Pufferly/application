import { useTranslation } from "react-i18next";
import { useServiceNotice } from "@/renderer/main_window/hooks/service-notice.use";
import { ApiError } from "@/renderer/main_window/interfaces/api-error.interface";
import { Notice } from "@/renderer/main_window/interfaces/notice.interface";
import { apiErrorText } from "@/renderer/main_window/utils/api-error.util";

export const useAuthNotice = (error: ApiError | null, success: string | null = null): { notice: Notice; isOffline: boolean } => {
	const { t, i18n } = useTranslation();
	const { notice, isOffline } = useServiceNotice();

	if (error && !isOffline) return { notice: { text: apiErrorText(t, i18n.language, error), kind: "error" }, isOffline }
	if (success && !isOffline) return { notice: { text: success, kind: "success" }, isOffline }
	return { notice: { text: notice, kind: "warning" }, isOffline }
}