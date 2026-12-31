import { useCallback } from "react";
import { accountApi } from "@/api/account.api";
import { microsoftApi } from "@/api/microsoft.api";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { useAuthRequest } from "@/renderer/main_window/hooks/auth-request.use";
import { useRouteNavigate } from "@/renderer/main_window/hooks/route-navigate.use";
import { ApiError } from "@/renderer/main_window/interfaces/api-error.interface";

const FINAL_ERRORS = ["restore-expired", "account-restored"];

export const useAccountRestore = (deletion: ApiError | null) => {
	const navigate = useRouteNavigate();
	const { error, isLoading, send } = useAuthRequest();
	const restoreToken = deletion?.restoreToken;

	const leave = useCallback(() => {
		void microsoftApi.cancel();
		navigate(ROUTES.auth);
	}, [navigate]);

	return {
		error, isLoading, leave,
		isOver: !restoreToken || FINAL_ERRORS.includes(error?.code ?? ""),
		restore: () => {
			if (restoreToken) void send(() => accountApi.restore(restoreToken));
		}
	}
}