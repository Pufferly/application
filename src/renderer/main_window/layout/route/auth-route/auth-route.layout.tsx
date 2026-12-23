import { motion } from "framer-motion";
import { ReactNode } from "react";
import styles from "@/renderer/main_window/layout/route/auth-route/auth-route.module.scss";
import { AuthRoute } from "@/renderer/main_window/layout/route/auth-route/auth-route.parts";
import { fadeSlideYAnimated } from "@/renderer/main_window/animated/fade-slide-y.animated";
import { TitleWidget } from "@/shared/widget";

interface AuthRouteLayoutProps {
	title: string;
	text: string;
	children?: ReactNode;
}

export const AuthRouteLayout = ({ title, text, children }: AuthRouteLayoutProps) => (
	<div className={styles["auth"]}>
		<motion.section
			variants={fadeSlideYAnimated}
			initial="initial"
			animate="animate"
			aria-labelledby="auth-title"
			className={styles["auth__card"]}
		>
			<header className={styles["auth__header"]}>
				<TitleWidget />
				<h1
					id="auth-title"
					className={styles["auth__title"]}
				>
					{title}
				</h1>
				<p className={styles["auth__text"]}>{text}</p>
			</header>
			{children}
		</motion.section>
		<AuthRoute.Footer />
	</div>
);

AuthRouteLayout.displayName = "AuthRouteLayout";