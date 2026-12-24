import { useLayoutEffect, useRef, useState } from "react";
import { darken } from "@/renderer/main_window/utils/color.util";
import { snowCapPath } from "@/renderer/main_window/utils/snow-cap.util";
import styles from "@/renderer/main_window/widget/snow-cap/snow-cap.module.scss";

const SHADE = "#A9D3F2";
const WHITE = "#FFFFFF";
const SHADE_PART = 0.25;

export const SnowCapWidget = ({ color }: { color: string }) => {
	const capRef = useRef<SVGSVGElement>(null);
	const [width, setWidth] = useState(0);
	const path = width ? snowCapPath(width) : undefined;

	useLayoutEffect(() => {
		const cap = capRef.current;
		if (!cap) return;
		const measure = () => setWidth(cap.clientWidth);
		const sizes = new ResizeObserver(measure);
		measure();
		sizes.observe(cap);
		return () => sizes.disconnect();
	}, []);

	return (
		<svg
			ref={capRef}
			className={styles["snow-cap"]}
			aria-hidden
		>
			<path
				fill={color.toUpperCase() === WHITE ? SHADE : darken(color, SHADE_PART)}
				transform="translate(0 2)"
				d={path}
			/>
			<path
				fill={color}
				d={path}
			/>
		</svg>
	);
}

SnowCapWidget.displayName = "SnowCapWidget";