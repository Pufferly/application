import { Navigate, Route, Routes } from "react-router";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { useAccount } from "@/renderer/main_window/context/account.context";
import { AuthRouteLayout } from "@/renderer/main_window/layout/route/auth-route/auth-route.layout";
import { AuthStartRoute } from "@/renderer/main_window/routes/auth/auth-start/auth-start.route";
import { ForgotPasswordRoute } from "@/renderer/main_window/routes/auth/forgot-password/forgot-password.route";
import { MicrosoftRoute } from "@/renderer/main_window/routes/auth/microsoft/microsoft.route";
import { MicrosoftSignUpRoute } from "@/renderer/main_window/routes/auth/microsoft-sign-up/microsoft-sign-up.route";
import { NewPasswordRoute } from "@/renderer/main_window/routes/auth/new-password/new-password.route";
import { ResetCodeRoute } from "@/renderer/main_window/routes/auth/reset-code/reset-code.route";
import { SignInRoute } from "@/renderer/main_window/routes/auth/sign-in/sign-in.route";
import { SignUpRoute } from "@/renderer/main_window/routes/auth/sign-up/sign-up.route";
import { SignUpCodeRoute } from "@/renderer/main_window/routes/auth/sign-up-code/sign-up-code.route";
import { HomeRoute } from "@/renderer/main_window/routes/home/home.route";

export const AppRoutes = () => {
	const { isKnown, profile } = useAccount();
	if (!isKnown) return null;

	return (
		<Routes>
			<Route element={<AuthRouteLayout />}>
				{profile ? (
					<Route
						path={ROUTES.home}
						element={<HomeRoute />}
					/>
				) : (
					<>
						<Route
							path={ROUTES.auth}
							element={<AuthStartRoute />}
						/>
						<Route
							path={ROUTES.signIn}
							element={<SignInRoute />}
						/>
						<Route
							path={ROUTES.forgotPassword}
							element={<ForgotPasswordRoute />}
						/>
						<Route
							path={ROUTES.resetCode}
							element={<ResetCodeRoute />}
						/>
						<Route
							path={ROUTES.newPassword}
							element={<NewPasswordRoute />}
						/>
						<Route
							path={ROUTES.signUp}
							element={<SignUpRoute />}
						/>
						<Route
							path={ROUTES.signUpCode}
							element={<SignUpCodeRoute />}
						/>
						<Route
							path={ROUTES.microsoft}
							element={<MicrosoftRoute />}
						/>
						<Route
							path={ROUTES.microsoftSignUp}
							element={<MicrosoftSignUpRoute />}
						/>
					</>
				)}
			</Route>
			<Route
				path="*"
				element={
					<Navigate
						to={profile ? ROUTES.home : ROUTES.auth}
						replace
					/>
				}
			/>
		</Routes>
	);
}

AppRoutes.displayName = "AppRoutes";