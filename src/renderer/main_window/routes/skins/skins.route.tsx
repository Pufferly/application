import { lazy, Suspense } from "react";
import { useTranslation } from "react-i18next";
import { useAccount } from "@/renderer/main_window/context/account.context";
import { useGameSkins } from "@/renderer/main_window/hooks/game-skins.use";
import { useSkinWear } from "@/renderer/main_window/hooks/skin-wear.use";
import styles from "@/renderer/main_window/routes/skins/skins.module.scss";
import { Skins } from "@/renderer/main_window/routes/skins/skins.parts";
import { textureUrlOf } from "@/renderer/main_window/utils/skins.util";
import { NoticeWidget } from "@/renderer/main_window/widget/notice/notice.widget";
import { WholePixelText } from "@/shared/widget";

const PlayerCharacterWidget = lazy(() => import("@/renderer/main_window/widget/player-character/player-character.widget"));

export const SkinsRoute = () => {
	const { t } = useTranslation();
	const { profile, skin, skinId, skinModel } = useAccount();
	const { sections, isFailed, retry } = useGameSkins();
	const { chosen, error, wear } = useSkinWear(skinId);
	const wornId = chosen?.id ?? skinId;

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
			<div className={styles["skins__columns"]}>
				<div className={styles["skins__character"]}>
					<Suspense>
						{profile && (
							<PlayerCharacterWidget
								profile={profile}
								skinUrl={chosen ? textureUrlOf(chosen.id) : skin}
								skinModel={chosen ? chosen.model : skinModel}
							/>
						)}
					</Suspense>
				</div>
				<div className={styles["skins__choice"]}>
					<div className={styles["skins__notice"]}>
						<NoticeWidget
							text={error}
							kind="error"
						/>
					</div>
					{!sections && !isFailed && <Skins.Skeletons />}
					{isFailed && <Skins.Failed onRetry={retry} />}
					{sections?.map(section => (
						<Skins.Section
							key={section.title}
							section={section}
							wornId={wornId}
							onWear={skin => void wear(skin)}
						/>
					))}
				</div>
			</div>
		</section>
	);
}

SkinsRoute.displayName = "SkinsRoute";