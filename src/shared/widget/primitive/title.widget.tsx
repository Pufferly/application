import title from "@/assets/media/title.webp";

const WIDTH = 261;
const HEIGHT = 52;

export const TitleWidget = ({ height = HEIGHT }: { height?: number }) => (
	<img
		src={title}
		width={Math.round(WIDTH * height / HEIGHT)}
		height={height}
		alt="Pufferly"
		draggable={false}
	/>
);

TitleWidget.displayName = "TitleWidget";