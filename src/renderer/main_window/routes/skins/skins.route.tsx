import { lazy, Suspense } from "react";
import { useTranslation } from "react-i18next";
import { useAccount } from "@/renderer/main_window/context/account.context";
import styles from "@/renderer/main_window/routes/skins/skins.module.scss";
import { WholePixelText } from "@/shared/widget";

const PlayerCharacterWidget = lazy(() => import("@/renderer/main_window/widget/player-character/player-character.widget"));

export const SkinsRoute = () => {
	const { t } = useTranslation();
	const { profile, skin } = useAccount();

	return (
		<section
			data-full-width
			className={styles["skins"]}
		>
			<header className={styles["skins__header"]}>
				<h1 className={styles["skins__title"]}>
					<WholePixelText>{t("skins.title")}</WholePixelText>
				</h1>
			</header>
			<div className={styles["skins__character"]}>
				<Suspense>
					{profile && (
						<PlayerCharacterWidget
							profile={profile}
							skinUrl={skin}
						/>
					)}
				</Suspense>
			</div>
		</section>
	);
}

SkinsRoute.displayName = "SkinsRoute";