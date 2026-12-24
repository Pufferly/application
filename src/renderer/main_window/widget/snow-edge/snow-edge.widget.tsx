import clsx from "clsx";
import { useLayoutEffect, useRef, useState } from "react";
import { darken } from "@/renderer/main_window/utils/color.util";
import { shadeOffset, snowPath } from "@/renderer/main_window/utils/snow-cap.util";
import styles from "@/renderer/main_window/widget/snow-edge/snow-edge.module.scss";
import { CapShape } from "@/shared/interfaces/holiday.interface";

const SHADE = "#BFE3FB";
const WHITE = "#FFFFFF";
const SHADE_PART = 0.25;

interface SnowEdgeWidgetProps {
	color: string;
	shape?: CapShape;
	isSmall?: boolean;
}

export const SnowEdgeWidget = ({ color, shape = "wave", isSmall = false }: SnowEdgeWidgetProps) => {
	const edgeRef = useRef<SVGSVGElement>(null);
	const [width, setWidth] = useState(0);
	const size = isSmall ? "small" : "large";
	const path = width ? snowPath(width, size, shape) : undefined;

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
				styles["snow-edge"],
				{
					[styles["snow-edge--small"]]: isSmall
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

SnowEdgeWidget.displayName = "SnowEdgeWidget";