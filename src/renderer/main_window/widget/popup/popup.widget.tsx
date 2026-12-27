import { motion, useIsPresent } from "framer-motion";
import { ReactNode, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { popupBackdropAnimated, popupCardAnimated } from "@/renderer/main_window/animated/popup.animated";
import { useEscape } from "@/renderer/main_window/hooks/escape.use";
import { useFocusTrap } from "@/renderer/main_window/hooks/focus-trap.use";
import styles from "@/renderer/main_window/widget/popup/popup.module.scss";

interface PopupWidgetProps {
	title: string;
	text: string;
	actions: ReactNode;
	onClose: () => void;
}

export const PopupWidget = ({ title, text, actions, onClose }: PopupWidgetProps) => {
	const ref = useRef<HTMLDivElement>(null);
	const isPressedOutsideRef = useRef(false);
	const titleId = useId();
	const textId = useId();
	const isPresent = useIsPresent();
	useEscape(isPresent ? onClose : undefined, true);
	useFocusTrap(ref);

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
				if (event.target === event.currentTarget && isPressedOutsideRef.current) onClose();
			}}
		>
			<motion.div
				ref={ref}
				role="alertdialog"
				tabIndex={-1}
				aria-modal
				aria-labelledby={titleId}
				aria-describedby={textId}
				className={styles["popup__card"]}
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
				<div className={styles["popup__actions"]}>{actions}</div>
			</motion.div>
		</motion.div>,
		document.body
	);
}

PopupWidget.displayName = "PopupWidget";