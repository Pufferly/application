import { useCallback } from "react";
import { Navigate } from "react-router";
import { passwordResetApi } from "@/api/password-reset.api";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { useRouteNavigate } from "@/renderer/main_window/hooks/route-navigate.use";
import { useRouteState } from "@/renderer/main_window/hooks/route-state.use";
import { ApiError } from "@/renderer/main_window/interfaces/api-error.interface";
import { CodeState, ForgotPasswordState, NewPasswordState } from "@/renderer/main_window/interfaces/auth-state.interface";
import { AuthCodeLayout } from "@/renderer/main_window/layout/route/auth-route/auth-code.layout";

const ResetCode = ({ initial }: { initial: CodeState }) => {
	const { email, token } = initial;
	const navigate = useRouteNavigate();

	const openEmail = useCallback((error: ApiError | null) => {
		const state: ForgotPasswordState = { email, error }
		navigate(ROUTES.forgotPassword, { replace: true, state });
	}, [navigate, email]);

	const openNewPassword = () => {
		const state: NewPasswordState = { email, resetToken: token }
		navigate(ROUTES.newPassword, { replace: true, state });
	}

	const cancel = useCallback(() => void passwordResetApi.cancel(token).catch(() => undefined), [token]);
	const goBack = useCallback(() => {
		cancel();
		openEmail(null);
	}, [cancel, openEmail]);

	return (
		<AuthCodeLayout
			texts="reset-code"
			route={ROUTES.resetCode}
			state={initial}
			verify={code => passwordResetApi.verify(token, code)}
			resend={() => passwordResetApi.resend(token)}
			onVerified={openNewPassword}
			onLost={openEmail}
			onBack={goBack}
			onSwitch={() => {
				cancel();
				navigate(ROUTES.signIn, { replace: true });
			}}
		/>
	);
}

ResetCode.displayName = "ResetCode";

export const ResetCodeRoute = () => {
	const initial = useRouteState<CodeState>();
	if (initial) return <ResetCode initial={initial} />;

	return (
		<Navigate
			to={ROUTES.forgotPassword}
			replace
		/>
	);
}

ResetCodeRoute.displayName = "ResetCodeRoute";