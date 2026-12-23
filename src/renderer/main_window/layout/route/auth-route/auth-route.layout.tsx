import { AnimatePresence } from "framer-motion";
import { Fragment } from "react";
import { useLocation, useOutlet } from "react-router";
import styles from "@/renderer/main_window/layout/route/auth-route/auth-route.module.scss";
import { AuthRoute } from "@/renderer/main_window/layout/route/auth-route/auth-route.parts";

export const AuthRouteLayout = () => {
	const { pathname } = useLocation();
	const outlet = useOutlet();

	return (
		<div className={styles["auth"]}>
			<AnimatePresence mode="wait">
				<Fragment key={pathname}>{outlet}</Fragment>
			</AnimatePresence>
			<AuthRoute.Footer />
		</div>
	);
}

AuthRouteLayout.displayName = "AuthRouteLayout";