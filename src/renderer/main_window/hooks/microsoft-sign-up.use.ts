import { useTranslation } from "react-i18next";
import { microsoftApi } from "@/api/microsoft.api";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { ACCOUNT_LOCALES } from "@/renderer/main_window/constants/sign-up.constant";
import { useAuthRequest } from "@/renderer/main_window/hooks/auth-request.use";
import { useRouteNavigate } from "@/renderer/main_window/hooks/route-navigate.use";
import { useTerms } from "@/renderer/main_window/hooks/terms.use";
import { ApiError } from "@/renderer/main_window/interfaces/api-error.interface";
import { MicrosoftState } from "@/renderer/main_window/interfaces/microsoft.interface";
import { Locale } from "@/shared/interfaces/localization.interface";

export const useMicrosoftSignUp = () => {
	const { i18n } = useTranslation();
	const navigate = useRouteNavigate();
	const { termsVersion, isAccepted, setIsAccepted, askAgain } = useTerms();
	const { error, setError, isLoading, send } = useAuthRequest();

	const showError = (problem: ApiError) => {
		if (problem.code === "sign-up-expired" || problem.code === "account-created") {
			const state: MicrosoftState = { error: { code: problem.code === "account-created" ? problem.code : "microsoft-late" } }
			navigate(ROUTES.microsoft, { replace: true, state });
			return;
		}
		askAgain(problem);
		setError(problem);
	}

	const signUp = async () => microsoftApi.signUp(ACCOUNT_LOCALES[i18n.language as Locale], await termsVersion());

	return {
		error, isLoading, isAccepted,
		accept: (next: boolean) => {
			setIsAccepted(next);
			setError(null);
		},
		submit: () => void send(signUp, undefined, showError)
	}
}