import { useState } from "react";
import styles from "@/renderer/main_window/widget/player-head/player-head.module.scss";

const OLD_SKIN_HEIGHT = 32;

export const PlayerHeadWidget = ({ skinUrl }: { skinUrl: string | null }) => {
	const [hasHat, setHasHat] = useState(false);

	return (
		<span className={styles["player-head"]}>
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