import { Navigate, Route, Routes } from "react-router";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { useAccount } from "@/renderer/main_window/context/account.context";
import { AuthRouteLayout } from "@/renderer/main_window/layout/route/auth-route/auth-route.layout";
import { AuthStartRoute } from "@/renderer/main_window/routes/auth/auth-start/auth-start.route";
import { SignInRoute } from "@/renderer/main_window/routes/auth/sign-in/sign-in.route";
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