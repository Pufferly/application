import { motion } from "framer-motion";
import { ReactNode } from "react";
import styles from "@/layouts/auth/auth.module.scss";
import { fadeSlideYAnimated } from "@/shared/animated/fade-slide-y.animated";
import { TitleWidget } from "@/shared/title/title.widget";

interface AuthLayoutProps {
	title: string;
	text: string;
	children?: ReactNode;
}

export const AuthLayout = ({ title, text, children }: AuthLayoutProps) => (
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
	</div>
);

AuthLayout.displayName = "AuthLayout";