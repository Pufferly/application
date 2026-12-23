import clsx from "clsx";
import { useState } from "react";
import styles from "@/renderer/main_window/widget/player-head/player-head.module.scss";

const OLD_SKIN_HEIGHT = 32;

interface PlayerHeadWidgetProps {
	skinUrl: string | null;
	size: "small" | "medium" | "large";
}

export const PlayerHeadWidget = ({ skinUrl, size }: PlayerHeadWidgetProps) => {
	const [hasHat, setHasHat] = useState(false);

	return (
		<span
			className={clsx(
				styles["player-head"],
				styles[`player-head--${size}`]
			)}
		>
			{skinUrl && (
				<img
					src={skinUrl}
					alt=""
					className={styles["player-head__face"]}
					onLoad={event => setHasHat(event.currentTarget.naturalHeight > OLD_SKIN_HEIGHT)}
				/>
			)}
			{skinUrl && hasHat && (
				<img
					src={skinUrl}
					alt=""
					className={styles["player-head__hat"]}
				/>
			)}
		</span>
	);
}

PlayerHeadWidget.displayName = "PlayerHeadWidget";