import { useCallback } from "react";
import { Navigate } from "react-router";
import { signUpApi } from "@/api/sign-up.api";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { useRouteNavigate } from "@/renderer/main_window/hooks/route-navigate.use";
import { useRouteState } from "@/renderer/main_window/hooks/route-state.use";
import { ApiError } from "@/renderer/main_window/interfaces/api-error.interface";
import { SignInState, SignUpCodeState, SignUpState } from "@/renderer/main_window/interfaces/auth-state.interface";
import { AuthCodeLayout } from "@/renderer/main_window/layout/route/auth-route/auth-code.layout";

const SignUpCode = ({ initial }: { initial: SignUpCodeState }) => {
	const { email, token, draft } = initial;
	const navigate = useRouteNavigate();

	const openForm = useCallback((error: ApiError | null) => {
		const state: SignUpState = { draft, error }
		navigate(ROUTES.signUp, { replace: true, state });
	}, [navigate, draft]);

	const goBack = useCallback(() => {
		void signUpApi.cancel(token).catch(() => undefined);
		openForm(null);
	}, [token, openForm]);

	const leave = (error: ApiError) => {
		if (error.code === "account-created") {
			const state: SignInState = { login: email, success: "account-created" }
			navigate(ROUTES.signIn, { replace: true, state });
		} else {
			openForm(error);
		}
	}

	return (
		<AuthCodeLayout
			texts="sign-up-code"
			route={ROUTES.signUpCode}
			state={initial}
			verify={code => signUpApi.verify(token, code)}
			resend={() => signUpApi.resend(token)}
			onLost={leave}
			onBack={goBack}
			onSwitch={goBack}
		/>
	);
}

SignUpCode.displayName = "SignUpCode";

export const SignUpCodeRoute = () => {
	const initial = useRouteState<SignUpCodeState>();
	if (initial) return <SignUpCode initial={initial} />;

	return (
		<Navigate
			to={ROUTES.signUp}
			replace
		/>
	);
}

SignUpCodeRoute.displayName = "SignUpCodeRoute";