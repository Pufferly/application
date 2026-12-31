import { AnimatePresence } from "framer-motion";
import { Navigate, Route, Routes, useLocation } from "react-router";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { useAccount } from "@/renderer/main_window/context/account.context";
import { AuthRouteLayout } from "@/renderer/main_window/layout/route/auth-route/auth-route.layout";
import { HomeRouteLayout } from "@/renderer/main_window/layout/route/home-route/home-route.layout";
import { AccountRoute } from "@/renderer/main_window/routes/account/account.route";
import { AuthStartRoute } from "@/renderer/main_window/routes/auth/auth-start/auth-start.route";
import { ForgotPasswordRoute } from "@/renderer/main_window/routes/auth/forgot-password/forgot-password.route";
import { MicrosoftRoute } from "@/renderer/main_window/routes/auth/microsoft/microsoft.route";
import { MicrosoftSignUpRoute } from "@/renderer/main_window/routes/auth/microsoft-sign-up/microsoft-sign-up.route";
import { NewPasswordRoute } from "@/renderer/main_window/routes/auth/new-password/new-password.route";
import { ResetCodeRoute } from "@/renderer/main_window/routes/auth/reset-code/reset-code.route";
import { RestoreRoute } from "@/renderer/main_window/routes/auth/restore/restore.route";
import { SignInRoute } from "@/renderer/main_window/routes/auth/sign-in/sign-in.route";
import { SignUpRoute } from "@/renderer/main_window/routes/auth/sign-up/sign-up.route";
import { SignUpCodeRoute } from "@/renderer/main_window/routes/auth/sign-up-code/sign-up-code.route";
import { CatalogRoute } from "@/renderer/main_window/routes/catalog/catalog.route";
import { HomeRoute } from "@/renderer/main_window/routes/home/home.route";
import { InstanceConfigureRoute } from "@/renderer/main_window/routes/instance-configure/instance-configure.route";
import { InstanceRoute } from "@/renderer/main_window/routes/instance/instance.route";
import { InstancesRoute } from "@/renderer/main_window/routes/instances/instances.route";
import { NewsRoute } from "@/renderer/main_window/routes/news/news.route";
import { PackRoute } from "@/renderer/main_window/routes/pack/pack.route";
import { SkinsRoute } from "@/renderer/main_window/routes/skins/skins.route";
import { ScaleRouteWidget } from "@/renderer/main_window/widget/scale-route/scale-route.widget";

const redirectTo = (route: string) => (
	<Route
		path="*"
		element={
			<Navigate
				to={route}
				replace
			/>
		}
	/>
);

export const AppRoutes = () => {
	const location = useLocation();
	const { isKnown, profile, skin } = useAccount();
	if (!isKnown) return null;

	return (
		<AnimatePresence mode="wait">
			{profile ? (
				<ScaleRouteWidget key="home">
					<Routes location={location}>
						<Route
							element={
								<HomeRouteLayout
									profile={profile}
									skin={skin}
								/>
							}
						>
							<Route
								path={ROUTES.home}
								element={<HomeRoute />}
							/>
							<Route
								path={ROUTES.news}
								element={<NewsRoute />}
							/>
							<Route
								path={ROUTES.instances}
								element={<InstancesRoute />}
							/>
							<Route
								path={ROUTES.instance}
								element={<InstanceRoute />}
							/>
							<Route
								path={ROUTES.instanceConfigure}
								element={<InstanceConfigureRoute />}
							/>
							<Route
								path={ROUTES.catalog}
								element={<CatalogRoute />}
							/>
							<Route
								path={ROUTES.catalogPack}
								element={<PackRoute />}
							/>
							<Route
								path={ROUTES.skins}
								element={<SkinsRoute />}
							/>
							<Route
								path={ROUTES.account}
								element={<AccountRoute />}
							/>
						</Route>
						{redirectTo(ROUTES.home)}
					</Routes>
				</ScaleRouteWidget>
			) : (
				<ScaleRouteWidget key="auth">
					<Routes location={location}>
						<Route element={<AuthRouteLayout />}>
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
							<Route
								path={ROUTES.restore}
								element={<RestoreRoute />}
							/>
						</Route>
						{redirectTo(ROUTES.auth)}
					</Routes>
				</ScaleRouteWidget>
			)}
		</AnimatePresence>
	);
}

AppRoutes.displayName = "AppRoutes";