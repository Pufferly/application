import clsx from "clsx";
import { motion } from "framer-motion";
import { ComponentType, PropsWithChildren, ReactNode, useId, useRef } from "react";
import { useTranslation } from "react-i18next";
import { slideInBackdropAnimated, slideInPanelAnimated } from "@/renderer/main_window/animated/slide-in-panel.animated";
import { useEscape } from "@/renderer/main_window/hooks/escape.use";
import { useFocusTrap } from "@/renderer/main_window/hooks/focus-trap.use";
import styles from "@/renderer/main_window/widget/slide-in-panel/slide-in-panel.module.scss";

export type SlideInPanelProps = PropsWithChildren<{
	title: string;
	icon: ComponentType<{ size?: number }>;
	toolbar?: ReactNode;
	isNarrow?: boolean;
	onClose: () => void;
}>

const Overlay = ({ title, icon: Icon, toolbar, isNarrow = false, onClose, children }: SlideInPanelProps) => {
	const { t } = useTranslation();
	const ref = useRef<HTMLDivElement>(null);
	const titleId = useId();
	useEscape(onClose);
	useFocusTrap(ref);

	return (
		<motion.div
			className={styles["slide-in-panel"]}
			animate={{ pointerEvents: "auto" }}
			exit={{ pointerEvents: "none" }}
		>
			<motion.div
				className={styles["slide-in-panel__backdrop"]}
				variants={slideInBackdropAnimated}
				initial="initial"
				animate="animate"
				exit="exit"
				onClick={onClose}
			/>
			<motion.div
				ref={ref}
				role="dialog"
				tabIndex={-1}
				aria-modal
				aria-labelledby={titleId}
				className={clsx(
					styles["slide-in-panel__panel"],
					{
						[styles["slide-in-panel__panel--narrow"]]: isNarrow
					}
				)}
				variants={slideInPanelAnimated}
				initial="initial"
				animate="animate"
				exit="exit"
			>
				<header className={styles["slide-in-panel__header"]}>
					<button
						type="button"
						aria-label={t("slide-in-panel.close")}
						className={styles["slide-in-panel__close"]}
						onClick={onClose}
					>
						<Icon size={24} />
					</button>
					<h2
						id={titleId}
						className={styles["slide-in-panel__title"]}
					>
						{title}
					</h2>
				</header>
				{toolbar && <div className={styles["slide-in-panel__toolbar"]}>{toolbar}</div>}
				<div className={styles["slide-in-panel__body"]}>{children}</div>
			</motion.div>
		</motion.div>
	);
}

Overlay.displayName = "SlideInPanel.Overlay";

export const SlideInPanel = { Overlay }