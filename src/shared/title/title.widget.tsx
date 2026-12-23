import title from "@/shared/title/title.webp";

export const TitleWidget = () => (
	<img
		src={title}
		width={261}
		height={52}
		alt="Pufferly"
		draggable={false}
	/>
);

TitleWidget.displayName = "TitleWidget";