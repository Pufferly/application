import clsx from "clsx";
import { PropsWithChildren } from "react";
import { createPortal } from "react-dom";
import styles from "@/shared/widget/base-widget/tooltip/tooltip.module.scss";
import { useTooltip } from "@/shared/hooks/base-widget/tooltip.use";

type TooltipWidgetProps = PropsWithChildren<{
	text: string;
	shortcut?: string;
	isWide?: boolean;
}>

export const TooltipWidget = ({ text, shortcut, isWide = false, children }: TooltipWidgetProps) => {
	const { anchorRef, tooltipRef, isShown, position, anchorProps } = useTooltip(text);

	return (
		<span
			ref={anchorRef}
			className={clsx(
				styles["tooltip__anchor"],
				{
					[styles["tooltip__anchor--wide"]]: isWide
				}
			)}
			{...anchorProps}
		>
			{children}
			{isShown && createPortal(
				<div
					ref={tooltipRef}
					role="tooltip"
					className={clsx(
						styles["tooltip"],
						position && styles[`tooltip--${position.placement}`]
					)}
					style={{ left: position?.left, top: position?.top, width: position?.width }}
				>
					{text}
					{shortcut && <kbd className={styles["tooltip__shortcut"]}>{shortcut}</kbd>}
					<span
						className={styles["tooltip__arrow"]}
						style={{ left: position?.arrowLeft }}
					/>
				</div>,
				document.body
			)}
		</span>
	);
}