import { motion } from "framer-motion";
import { PropsWithChildren } from "react";
import { scaleRouteAnimated } from "@/renderer/main_window/animated/scale-route.animated";
import styles from "@/renderer/main_window/widget/scale-route/scale-route.module.scss";

export const ScaleRouteWidget = ({ children }: PropsWithChildren) => (
	<motion.div
		variants={scaleRouteAnimated}
		initial="initial"
		animate="animate"
		exit="exit"
		className={styles["scale-route"]}
	>
		{children}
	</motion.div>
);

ScaleRouteWidget.displayName = "ScaleRouteWidget";