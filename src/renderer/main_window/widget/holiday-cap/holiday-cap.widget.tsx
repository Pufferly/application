import { useHoliday } from "@/renderer/main_window/context/holiday.context";
import { holidayCap } from "@/renderer/main_window/utils/holiday-look.util";
import styles from "@/renderer/main_window/widget/holiday-cap/holiday-cap.module.scss";
import { HolidayEdgeWidget } from "@/renderer/main_window/widget/holiday-edge/holiday-edge.widget";
import { CapPlace } from "@/shared/interfaces/holiday.interface";

export const HolidayCapWidget = ({ place }: { place: CapPlace }) => {
	const cap = holidayCap(useHoliday(), place);

	if (cap?.image) {
		return (
			<span
				className={styles["holiday-cap"]}
				style={{ backgroundImage: `url("${cap.image}")` }}
				aria-hidden
			/>
		);
	}
	return cap?.shape && (
		<HolidayEdgeWidget
			color={cap.color}
			shape={cap.shape}
			isSmall
		/>
	);
}

HolidayCapWidget.displayName = "HolidayCapWidget";