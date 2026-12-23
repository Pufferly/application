import { useTranslation } from "react-i18next";
import { NewPlayer } from "@/renderer/main_window/interfaces/microsoft.interface";
import styles from "@/renderer/main_window/routes/auth/microsoft-sign-up/microsoft-sign-up.module.scss";
import { PlayerHeadWidget } from "@/renderer/main_window/widget/player-head/player-head.widget";

const Player = ({ name, email, skinUrl }: NewPlayer) => {
	const { t } = useTranslation();

	return (
		<div className={styles["player"]}>
			<PlayerHeadWidget
				skinUrl={skinUrl}
				size="large"
			/>
			<div className={styles["player__texts"]}>
				<strong className={styles["player__name"]}>{name}</strong>
				<span className={styles["player__email"]}>{email ?? t("auth-start.microsoft.title")}</span>
			</div>
		</div>
	);
}

Player.displayName = "MicrosoftSignUp.Player";

export const MicrosoftSignUp = { Player }