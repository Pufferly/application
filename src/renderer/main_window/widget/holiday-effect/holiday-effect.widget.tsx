import { useEffect, useRef } from "react";
import { useHoliday } from "@/renderer/main_window/context/holiday.context";
import { useHolidayPicture } from "@/renderer/main_window/hooks/holiday-picture.use";
import { NEW_PROGRESS, playEffect } from "@/renderer/main_window/utils/holiday-effect.util";
import styles from "@/renderer/main_window/widget/holiday-effect/holiday-effect.module.scss";
import { HolidayEffect } from "@/shared/interfaces/holiday.interface";
import { holidayImage } from "@/shared/utils/holiday.util";

export const HolidayEffectWidget = ({ effect }: { effect: HolidayEffect }) => {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const progressRef = useRef({ ...NEW_PROGRESS });
	const image = useHolidayPicture("effect");
	const isWaiting = !image && holidayImage(useHoliday(), "effect") !== null;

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