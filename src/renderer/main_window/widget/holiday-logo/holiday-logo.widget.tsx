import { useHolidayPicture } from "@/renderer/main_window/hooks/holiday-picture.use";
import { LogoMarkWidget, TitleWidget } from "@/shared/widget";

export const HolidayTitleWidget = ({ height }: { height?: number }) => (
	<TitleWidget
		height={height}
		picture={useHolidayPicture("logo")}
	/>
);

HolidayTitleWidget.displayName = "HolidayTitleWidget";

export const HolidayMarkWidget = ({ size }: { size: number }) => (
	<LogoMarkWidget
		size={size}
		picture={useHolidayPicture("mark")}
	/>
);

HolidayMarkWidget.displayName = "HolidayMarkWidget";