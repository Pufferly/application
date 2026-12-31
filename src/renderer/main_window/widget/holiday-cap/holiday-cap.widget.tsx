import { useRef } from "react";
import { useHoliday } from "@/renderer/main_window/context/holiday.context";
import { useCapFit } from "@/renderer/main_window/hooks/cap-fit.use";
import { cornerShift } from "@/renderer/main_window/utils/cap-fit.util";
import { holidayCap } from "@/renderer/main_window/utils/holiday-look.util";
import styles from "@/renderer/main_window/widget/holiday-cap/holiday-cap.module.scss";
import { HolidayEdgeWidget } from "@/renderer/main_window/widget/holiday-edge/holiday-edge.widget";
import { CapPlace } from "@/shared/interfaces/holiday.interface";

const OVERHANG = 5;

const CapImage = ({ image }: { image: string }) => {
	const imageRef = useRef<HTMLSpanElement>(null);
	const fit = useCapFit(imageRef);
	const inset = fit ? cornerShift(fit.radius) - OVERHANG : -OVERHANG;

	return (
		<span
			ref={imageRef}
			className={styles["holiday-cap"]}
			style={{ backgroundImage: `url("${image}")`, left: inset, right: inset }}
			aria-hidden
		/>
	);
}

CapImage.displayName = "CapImage";

export const HolidayCapWidget = ({ place }: { place: CapPlace }) => {
	const cap = holidayCap(useHoliday(), place);

	if (cap?.image) return <CapImage image={cap.image} />;
	return cap?.shape && (
		<HolidayEdgeWidget
			color={cap.color}
			shape={cap.shape}
			isSmall
		/>
	);
}

HolidayCapWidget.displayName = "HolidayCapWidget";