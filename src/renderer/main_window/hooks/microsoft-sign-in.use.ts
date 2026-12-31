import { useCallback, useEffect, useRef, useState } from "react";
import { microsoftApi } from "@/api/microsoft.api";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { useRouteNavigate } from "@/renderer/main_window/hooks/route-navigate.use";
import { ApiError } from "@/renderer/main_window/interfaces/api-error.interface";
import { MicrosoftStage } from "@/renderer/main_window/interfaces/microsoft.interface";
import { apiErrorOf } from "@/renderer/main_window/utils/api-error.util";
import { useAsyncLoading } from "@/shared/hooks/async-loading.use";

const TEMPORARY = [
	"no-connection", "server-unavailable", "maintenance", "switched-off", "too-many-attempts", "microsoft-down", "mojang-unavailable", "account-created", "microsoft-late"
];

export const useMicrosoftSignIn = (initialError: ApiError | null) => {
	const navigate = useRouteNavigate();
	const [stage, setStage] = useState<MicrosoftStage>(initialError ? "failed" : "loading");
	const [error, setError] = useState(initialError);
	const [userCode, setUserCode] = useState("");
	const isConfirmedRef = useRef(initialError !== null);
	const attemptRef = useRef(0);
	const { isLoading, load } = useAsyncLoading();

	const run = useCallback(async () => {
		attemptRef.current += 1;
		const attempt = attemptRef.current;
		const isCurrent = () => attempt === attemptRef.current;
		const show = (next: MicrosoftStage, problem: ApiError | null = null) => {
			setStage(next);
			setError(problem);
		}
		try {
			if (!isConfirmedRef.current) {
				const started = await load(microsoftApi.start);
				if (!started || !isCurrent()) return;
				setUserCode(started.userCode);
				show("code");
				await microsoftApi.wait();
				if (!isCurrent()) return;
				isConfirmedRef.current = true;
				show("signing");
			}
			const player = await load(microsoftApi.finish);
			if (player && isCurrent()) navigate(ROUTES.microsoftSignUp, { replace: true, state: player });
		} catch (problem) {
			if (!isCurrent()) return;
			const failure = apiErrorOf(problem);
			if (failure.code === "account-deleting") {
				navigate(ROUTES.restore, { replace: true, state: failure });
				return;
			}
			isConfirmedRef.current = isConfirmedRef.current && TEMPORARY.includes(failure.code);
			show("failed", failure);
		}
	}, [navigate, load]);

	useEffect(() => {
		if (!initialError) void run();
		return () => {
			attemptRef.current += 1;
		}
	}, [initialError, run]);

	const cancel = useCallback(() => {
		attemptRef.current += 1;
		void microsoftApi.cancel();
	}, []);

	return { stage, error, userCode, isLoading, retry: () => void run(), cancel }
}