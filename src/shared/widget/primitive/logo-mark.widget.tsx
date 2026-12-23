import mark from "@/assets/media/logo-mark.png";

export const LogoMarkWidget = ({ size }: { size: number }) => (
	<img
		src={mark}
		width={size}
		height={size}
		alt=""
		draggable={false}
	/>
);

LogoMarkWidget.displayName = "LogoMarkWidget";