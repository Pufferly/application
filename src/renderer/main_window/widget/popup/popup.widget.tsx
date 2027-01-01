import clsx from "clsx";
import { motion, useIsPresent } from "framer-motion";
import { PropsWithChildren, ReactNode, RefObject, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { popupBackdropAnimated, popupCardAnimated } from "@/renderer/main_window/animated/popup.animated";
import { useFocusTrap } from "@/renderer/main_window/hooks/focus-trap.use";
import styles from "@/renderer/main_window/widget/popup/popup.module.scss";
import { useEscape } from "@/shared/hooks/escape.use";

interface PopupWidgetProps {
	title: string;
	text: string;
	actions: ReactNode;
	focusRef?: RefObject<HTMLElement | null>;
	onClose?: () => void;
}

export const PopupWidget = ({ title, text, actions, focusRef, children, onClose }: PropsWithChildren<PopupWidgetProps>) => {
	const ref = useRef<HTMLDivElement>(null);
	const isPressedOutsideRef = useRef(false);
	const titleId = useId();
	const textId = useId();
	const isPresent = useIsPresent();
	useEscape(isPresent ? onClose : undefined, true);
	useFocusTrap(ref, focusRef);

	return createPortal(
		<motion.div
			className={styles["popup"]}
			variants={popupBackdropAnimated}
			initial="initial"
			animate="animate"
			exit="exit"
			onMouseDown={event => {
				isPressedOutsideRef.current = event.target === event.currentTarget;
			}}
			onClick={event => {
				if (event.target === event.currentTarget && isPressedOutsideRef.current) onClose?.();
			}}
		>
			<motion.div
				ref={ref}
				role={children ? "dialog" : "alertdialog"}
				tabIndex={-1}
				aria-modal
				aria-labelledby={titleId}
				aria-describedby={textId}
				className={clsx(
					styles["popup__card"],
					{
						[styles["popup__card--wide"]]: children
					}
				)}
				variants={popupCardAnimated}
			>
				<h2
					id={titleId}
					className={styles["popup__title"]}
				>
					{title}
				</h2>
				<p
					id={textId}
					className={styles["popup__text"]}
				>
					{text}
				</p>
				{children}
				<div className={styles["popup__actions"]}>{actions}</div>
			</motion.div>
		</motion.div>,
		document.body
	);
}

PopupWidget.displayName = "PopupWidget";