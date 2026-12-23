import { useState } from "react";
import { RESEND_DELAY } from "@/renderer/main_window/constants/auth.constant";
import { useAuthRequest } from "@/renderer/main_window/hooks/auth-request.use";
import { useRouteNavigate } from "@/renderer/main_window/hooks/route-navigate.use";
import { ApiError } from "@/renderer/main_window/interfaces/api-error.interface";
import { CodeState } from "@/renderer/main_window/interfaces/auth-state.interface";
import { apiErrorOf } from "@/renderer/main_window/utils/api-error.util";
import { secondsAfter } from "@/renderer/main_window/utils/countdown.util";
import { CODE_LENGTH } from "@/shared/constants/verification-code.constant";

const RETRIABLE = ["wrong-code", "too-many-attempts", "no-connection", "server-unavailable", "maintenance", "switched-off"];

export interface CodeFormOptions {
	route: string;
	state: CodeState;
	verify: (code: string) => Promise<void>;
	resend: () => Promise<void>;
	onVerified?: () => void;
	onLost: (error: ApiError) => void;
}

export const useCodeForm = ({ route, state, verify, resend, onVerified, onLost }: CodeFormOptions) => {
	const navigate = useRouteNavigate();
	const [code, setCode] = useState("");
	const [resendAt, setResendAt] = useState(state.resendAt);
	const [isResent, setIsResent] = useState(false);
	const { error, setError, isLoading, send } = useAuthRequest();

	const waitFor = (seconds: number) => {
		const next = secondsAfter(seconds);
		setResendAt(next);
		navigate(route, { replace: true, state: { ...state, resendAt: next } });
	}

	const showError = (problem: ApiError) => {
		setCode("");
		if (RETRIABLE.includes(problem.code)) {
			setError(problem);
		} else {
			onLost(problem);
		}
	}

	const submit = (value: string) => {
		setIsResent(false);
		void send(() => verify(value), onVerified, showError);
	}

	return {
		code, error, isLoading, isResent, resendAt,
		isFilled: code.length === CODE_LENGTH,
		changeCode: (value: string) => {
			setCode(value);
			setError(null);
			if (value.length === CODE_LENGTH) submit(value);
		},
		resend: async () => {
			setError(null);
			setIsResent(false);
			try {
				await resend();
				setCode("");
				setIsResent(true);
				waitFor(RESEND_DELAY);
			} catch (problem) {
				const failure = apiErrorOf(problem);
				showError(failure);
				if (failure.retryAfter) waitFor(failure.retryAfter);
			}
		},
		submit: () => submit(code)
	}
}