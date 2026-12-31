import { HolidayEffect, imageOf, NEW_PROGRESS } from "@pufferly/holiday";
import { playEffect } from "@pufferly/holiday/canvas";
import { useEffect, useRef } from "react";
import { useHoliday } from "@/renderer/main_window/context/holiday.context";
import { useHolidayPicture } from "@/renderer/main_window/hooks/holiday-picture.use";
import styles from "@/renderer/main_window/widget/holiday-effect/holiday-effect.module.scss";

export const HolidayEffectWidget = ({ effect }: { effect: HolidayEffect }) => {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const progressRef = useRef({ ...NEW_PROGRESS });
	const image = useHolidayPicture("effect");
	const isWaiting = !image && imageOf(useHoliday(), "effect") !== null;

	useEffect(() => {
		if (isWaiting || !canvasRef.current) return;
		return playEffect(canvasRef.current, effect, image, progressRef.current);
	}, [effect, image, isWaiting]);

	return (
		<canvas
			ref={canvasRef}
			className={styles["holiday-effect"]}
		/>
	);
}

HolidayEffectWidget.displayName = "HolidayEffectWidget";