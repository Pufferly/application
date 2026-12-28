import { type SkinModel, useSkinViewer } from "@pufferly/skin-viewer";
import clsx from "clsx";
import { useTranslation } from "react-i18next";
import { useOfflineReason } from "@/renderer/main_window/hooks/offline-reason.use";
import { Profile } from "@/renderer/main_window/interfaces/account.interface";
import { mainNameOf, providerOf } from "@/renderer/main_window/utils/profile.util";
import { PlayerBadgesWidget } from "@/renderer/main_window/widget/player-badges/player-badges.widget";
import styles from "@/renderer/main_window/widget/player-character/player-character.module.scss";

const BADGE_SIZE = 24;

interface PlayerCharacterWidgetProps {
	profile: Profile;
	skinUrl: string | null;
	skinModel: SkinModel | null;
	capeUrl: string | null;
	isFromBack: boolean;
}

export const PlayerCharacterWidget = ({ profile, skinUrl, skinModel, capeUrl, isFromBack }: PlayerCharacterWidgetProps) => {
	const { t } = useTranslation();
	const offlineReason = useOfflineReason();
	const hint = t("skins.turn-hint");
	const { boxRef, canvasRef, nameTagRef, hintRef, isReady, hasFailed } = useSkinViewer({
		skin: skinUrl,
		skinModel,
		cape: capeUrl,
		nameTag: mainNameOf(profile),
		hint,
		isLively: true,
		isWindowVisible: true,
		isFromBack
	});
	const isShown = skinUrl !== null && isReady && !hasFailed;
	const problem = hasFailed ? t("skins.failed") : skinUrl === null && offlineReason;

	return (
		<div className={styles["player-character"]}>
			<div
				ref={boxRef}
				className={clsx(
					styles["player-character__scene"],
					{
						[styles["player-character__scene--shown"]]: isShown
					}
				)}
			>
				<canvas
					ref={canvasRef}
					className={styles["player-character__canvas"]}
				/>
				<div
					ref={hintRef}
					className={styles["player-character__hint"]}
				>
					{hint}
				</div>
				<div
					ref={nameTagRef}
					className={styles["player-character__name"]}
				>
					{mainNameOf(profile)}
					<PlayerBadgesWidget
						provider={providerOf(profile)}
						role={profile.role}
						size={BADGE_SIZE}
					/>
				</div>
			</div>
			{problem && <p className={styles["player-character__problem"]}>{problem}</p>}
		</div>
	);
}

PlayerCharacterWidget.displayName = "PlayerCharacterWidget";

export default PlayerCharacterWidget;