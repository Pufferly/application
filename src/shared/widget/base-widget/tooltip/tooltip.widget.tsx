import clsx from "clsx";
import { PropsWithChildren } from "react";
import { createPortal } from "react-dom";
import styles from "@/shared/widget/base-widget/tooltip/tooltip.module.scss";
import { useTooltip } from "@/shared/hooks/base-widget/tooltip.use";

type TooltipWidgetProps = PropsWithChildren<{
	text: string;
}>

export const TooltipWidget = ({ text, children }: TooltipWidgetProps) => {
	const { anchorRef, tooltipRef, isShown, position, anchorProps } = useTooltip(text);

	return (
		<span
			ref={anchorRef}
			className={styles["tooltip__anchor"]}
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