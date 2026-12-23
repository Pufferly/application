import { MotionConfig } from "framer-motion";
import styles from "@/app.module.scss";
import { TitleBarLayout } from "@/layouts/title-bar/title-bar.layout";
import { AuthStartRoute } from "@/routes/auth-start/auth-start.route";

export const App = () => (
	<MotionConfig reducedMotion="user">
		<div className={styles["app"]}>
			<TitleBarLayout />
			<main className={styles["app__content"]}>
				<AuthStartRoute />
			</main>
		</div>
	</MotionConfig>
);