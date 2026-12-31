import { capOf, CapShape, shadeOf } from "@pufferly/holiday";
import clsx from "clsx";
import { useRef } from "react";
import { useCapFit } from "@/renderer/main_window/hooks/cap-fit.use";
import styles from "@/renderer/main_window/widget/holiday-edge/holiday-edge.module.scss";

const OVERHANG = 3;

interface HolidayEdgeWidgetProps {
	color: string;
	shape?: CapShape;
	isSmall?: boolean;
}

export const HolidayEdgeWidget = ({ color, shape = "wave", isSmall = false }: HolidayEdgeWidgetProps) => {
	const edgeRef = useRef<SVGSVGElement>(null);
	const fit = useCapFit(edgeRef);
	const cap = fit && capOf({ ...fit, size: isSmall ? "small" : "large", shape, overhang: OVERHANG });

	return (
		<svg
			ref={edgeRef}
			className={clsx(
				styles["holiday-edge"],
				{
					[styles["holiday-edge--small"]]: isSmall
				}
			)}
			style={cap ? { left: cap.start, width: cap.width } : undefined}
			aria-hidden
		>
			{cap && (
				<>
					<path
						fill={shadeOf(color)}
						transform={`translate(0 ${cap.shade})`}
						d={cap.path}
					/>
					<path
						fill={color}
						d={cap.path}
					/>
				</>
			)}
		</svg>
	);
}

HolidayEdgeWidget.displayName = "HolidayEdgeWidget";