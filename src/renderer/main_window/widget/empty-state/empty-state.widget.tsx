import { ComponentType, PropsWithChildren } from "react";
import styles from "@/renderer/main_window/widget/empty-state/empty-state.module.scss";

interface EmptyStateWidgetProps {
	icon: ComponentType<{ size?: number }>;
	title: string;
	text: string;
}

export const EmptyStateWidget = ({ icon: Icon, title, text, children }: PropsWithChildren<EmptyStateWidgetProps>) => (
	<div
		role="status"
		className={styles["empty-state"]}
	>
		<span className={styles["empty-state__icon"]}>
			<Icon size={32} />
		</span>
		<h2 className={styles["empty-state__title"]}>{title}</h2>
		<p className={styles["empty-state__text"]}>{text}</p>
		{children}
	</div>
);

EmptyStateWidget.displayName = "EmptyStateWidget";