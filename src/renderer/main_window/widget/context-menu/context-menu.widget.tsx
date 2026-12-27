import clsx from "clsx";
import { motion, useIsPresent } from "framer-motion";
import { createPortal } from "react-dom";
import { fadeAnimated } from "@/renderer/main_window/animated/fade.animated";
import { useContextMenu } from "@/renderer/main_window/hooks/context-menu.use";
import styles from "@/renderer/main_window/widget/context-menu/context-menu.module.scss";
import { TooltipWidget } from "@/shared/widget";

export type ContextMenuEntry = "divider" | {
	text: string;
	isDanger?: boolean;
	disabledReason?: string;
	onPress?: () => void;
}

interface ContextMenuWidgetProps {
	label: string;
	left: number;
	top: number;
	entries: ContextMenuEntry[];
	onClose: () => void;
}

export const ContextMenuWidget = ({ label, left, top, entries, onClose }: ContextMenuWidgetProps) => {
	const { ref, place, close, onKeyDown } = useContextMenu(left, top, useIsPresent(), onClose);

	return createPortal(
		<motion.div
			ref={ref}
			role="menu"
			tabIndex={-1}
			aria-label={label}
			className={styles["context-menu"]}
			style={place}
			variants={fadeAnimated}
			initial="initial"
			animate="animate"
			exit="exit"
			onKeyDown={onKeyDown}
		>
			{entries.map((entry, index) => {
				if (entry === "divider") {
					return (
						<div
							key={index}
							role="separator"
							className={styles["context-menu__divider"]}
						/>
					);
				}

				const { text, isDanger, disabledReason, onPress } = entry;
				const item = (
					<button
						key={index}
						type="button"
						role="menuitem"
						tabIndex={-1}
						aria-disabled={disabledReason !== undefined}
						className={clsx(
							styles["context-menu__item"],
							{
								[styles["context-menu__item--danger"]]: isDanger
							}
						)}
						onClick={() => {
							if (disabledReason !== undefined) return;
							close();
							onPress?.();
						}}
					>
						{text}
					</button>
				);

				return disabledReason === undefined ? item : (
					<TooltipWidget
						key={index}
						text={disabledReason}
						isWide
					>
						{item}
					</TooltipWidget>
				);
			})}
		</motion.div>,
		document.body
	);
}

ContextMenuWidget.displayName = "ContextMenuWidget";