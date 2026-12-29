import clsx from "clsx";
import { useLayoutEffect, useRef, useState } from "react";
import { shadeOffset, capPath } from "@/renderer/main_window/utils/holiday-cap.util";
import styles from "@/renderer/main_window/widget/holiday-edge/holiday-edge.module.scss";
import { CapShape } from "@/shared/interfaces/holiday.interface";
import { darken } from "@/shared/utils/color.util";

const SHADE = "#BFE3FB";
const WHITE = "#FFFFFF";
const SHADE_PART = 0.25;

interface HolidayEdgeWidgetProps {
	color: string;
	shape?: CapShape;
	isSmall?: boolean;
}

export const HolidayEdgeWidget = ({ color, shape = "wave", isSmall = false }: HolidayEdgeWidgetProps) => {
	const edgeRef = useRef<SVGSVGElement>(null);
	const [width, setWidth] = useState(0);
	const size = isSmall ? "small" : "large";
	const path = width ? capPath(width, size, shape) : undefined;

	useLayoutEffect(() => {
		const edge = edgeRef.current;
		if (!edge) return;
		const measure = () => setWidth(edge.clientWidth);
		const sizes = new ResizeObserver(measure);
		measure();
		sizes.observe(edge);
		return () => sizes.disconnect();
	}, []);

	return (
		<svg
			ref={edgeRef}
			className={clsx(
				styles["holiday-edge"],
				{
					[styles["holiday-edge--small"]]: isSmall
				}
			)}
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