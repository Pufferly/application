import title from "@/assets/media/title.webp";
import styles from "@/shared/widget/primitive/logo.module.scss";

const WIDTH = 261;
const HEIGHT = 52;

interface TitleWidgetProps {
	height?: number;
	picture?: string | null;
}

export const TitleWidget = ({ height = HEIGHT, picture }: TitleWidgetProps) => (
	<img
		src={picture ?? title}
		width={Math.round(WIDTH * height / HEIGHT)}
		height={height}
		alt="Pufferly"
		draggable={false}
		className={styles["logo"]}
	/>
);

TitleWidget.displayName = "TitleWidget";