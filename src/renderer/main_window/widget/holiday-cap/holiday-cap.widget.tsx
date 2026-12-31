import { CapPlace, softStart } from "@pufferly/holiday";
import { useRef } from "react";
import { useHoliday } from "@/renderer/main_window/context/holiday.context";
import { useCapFit } from "@/renderer/main_window/hooks/cap-fit.use";
import { holidayCap } from "@/renderer/main_window/utils/holiday-look.util";
import styles from "@/renderer/main_window/widget/holiday-cap/holiday-cap.module.scss";
import { HolidayEdgeWidget } from "@/renderer/main_window/widget/holiday-edge/holiday-edge.widget";

const OVERHANG = 5;

const CapImage = ({ picture }: { picture: string }) => {
	const imageRef = useRef<HTMLSpanElement>(null);
	const fit = useCapFit(imageRef);
	const inset = fit ? softStart(fit.radius, OVERHANG) : -OVERHANG;

	return (
		<span
			ref={imageRef}
			className={styles["holiday-cap"]}
			style={{ backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(picture)}")`, left: inset, right: inset }}
			aria-hidden
		/>
	);
}

CapImage.displayName = "CapImage";

export const HolidayCapWidget = ({ place }: { place: CapPlace }) => {
	const cap = holidayCap(useHoliday(), place);

	if (!cap) return null;
	if (cap.picture !== null) return <CapImage picture={cap.picture} />;
	return (
		<HolidayEdgeWidget
			color={cap.color}
			shape={cap.shape}
			isSmall
		/>
	);
}

HolidayCapWidget.displayName = "HolidayCapWidget";