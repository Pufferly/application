import clsx from "clsx";
import { useRef } from "react";
import { useCapFit } from "@/renderer/main_window/hooks/cap-fit.use";
import { cornerShift } from "@/renderer/main_window/utils/cap-fit.util";
import { capPath, hugInset, isHugging, shadeOffset } from "@/renderer/main_window/utils/holiday-cap.util";
import styles from "@/renderer/main_window/widget/holiday-edge/holiday-edge.module.scss";
import { CapShape } from "@/shared/interfaces/holiday.interface";
import { darken } from "@/shared/utils/color.util";

const SHADE = "#BFE3FB";
const WHITE = "#FFFFFF";
const SHADE_PART = 0.25;
const OVERHANG = 3;

const insetOf = (radius: number, isHugged: boolean): number => isHugged ? hugInset(radius) : cornerShift(radius) - OVERHANG;

interface HolidayEdgeWidgetProps {
	color: string;
	shape?: CapShape;
	isSmall?: boolean;
}

export const HolidayEdgeWidget = ({ color, shape = "wave", isSmall = false }: HolidayEdgeWidgetProps) => {
	const edgeRef = useRef<SVGSVGElement>(null);
	const fit = useCapFit(edgeRef);
	const size = isSmall ? "small" : "large";
	const inset = fit ? insetOf(fit.radius, isHugging(size, shape)) : 0;
	const width = fit ? fit.width - inset * 2 : 0;
	const path = fit ? capPath(width, fit.radius, size, shape) : undefined;

	return (
		<svg
			ref={edgeRef}
			className={clsx(
				styles["holiday-edge"],
				{
					[styles["holiday-edge--small"]]: isSmall
				}
			)}
			style={fit ? { left: inset, width } : undefined}
			aria-hidden
		>
			<path
				fill={color.toUpperCase() === WHITE ? SHADE : darken(color, SHADE_PART)}
				transform={`translate(0 ${shadeOffset(size)})`}
				d={path}
			/>
			<path
				fill={color}
				d={path}
			/>
		</svg>
	);
}

HolidayEdgeWidget.displayName = "HolidayEdgeWidget";