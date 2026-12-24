import mark from "@/assets/media/logo-mark.png";
import styles from "@/shared/widget/primitive/logo.module.scss";

interface LogoMarkWidgetProps {
	size: number;
	picture?: string | null;
}

export const LogoMarkWidget = ({ size, picture }: LogoMarkWidgetProps) => (
	<img
		src={picture ?? mark}
		width={size}
		height={size}
		alt=""
		draggable={false}
		className={styles["logo"]}
	/>
);

LogoMarkWidget.displayName = "LogoMarkWidget";