import { AnimatePresence } from "framer-motion";
import { lazy, Suspense } from "react";
import { useTranslation } from "react-i18next";
import { useAccount } from "@/renderer/main_window/context/account.context";
import { useGameSkins } from "@/renderer/main_window/hooks/game-skins.use";
import { useOwnSkins } from "@/renderer/main_window/hooks/own-skins.use";
import { useSkinAdd } from "@/renderer/main_window/hooks/skin-add.use";
import { useSkinDelete } from "@/renderer/main_window/hooks/skin-delete.use";
import { useSkinWear } from "@/renderer/main_window/hooks/skin-wear.use";
import { AccountState, Profile } from "@/renderer/main_window/interfaces/account.interface";
import styles from "@/renderer/main_window/routes/skins/skins.module.scss";
import { Skins } from "@/renderer/main_window/routes/skins/skins.parts";
import { providerOf } from "@/renderer/main_window/utils/profile.util";
import { ownSkinOf } from "@/renderer/main_window/utils/skins.util";
import { NoticeWidget } from "@/renderer/main_window/widget/notice/notice.widget";
import { WholePixelText } from "@/shared/widget";

const PlayerCharacterWidget = lazy(() => import("@/renderer/main_window/widget/player-character/player-character.widget"));
const GAME_SKELETONS = 9;
const OWN_SKELETONS = 2;

interface WardrobeProps extends Pick<AccountState, "skin" | "skinId" | "skinModel"> {
	profile: Profile;
}

const Wardrobe = ({ profile, skin, skinId, skinModel }: WardrobeProps) => {
	const { t } = useTranslation();
	const isMicrosoft = providerOf(profile) === "microsoft";
	const { sections, isFailed, retry } = useGameSkins();
	const { own, error: ownError, isFailed: isOwnFailed, retry: retryOwn, put, change, drop, changeArms } = useOwnSkins(profile.id, skinId !== null);
	const { chosen, error, wear } = useSkinWear({ id: skinId, model: skinModel }, ({ ownId }, textureId) => {
		if (ownId && textureId) change(ownId, { textureId });
	});
	const adding = useSkinAdd(added => {
		put(added);
		void wear(ownSkinOf(added, isMicrosoft));
	});
	const deleting = useSkinDelete(drop);
	const wornId = chosen?.id ?? skinId;
	const isFull = own !== null && own.skins.length >= own.limit;

	return (
		<div className={styles["skins__columns"]}>
			<div className={styles["skins__character"]}>
				<Suspense>
					<PlayerCharacterWidget
						profile={profile}
						skinUrl={chosen ? chosen.url : skin}
						skinModel={chosen ? chosen.model : skinModel}
					/>
				</Suspense>
			</div>
			<div className={styles["skins__choice"]}>
				<div className={styles["skins__notice"]}>
					<NoticeWidget
						text={error ?? ownError ?? (adding.isBroken ? t("skins.errors.skin-broken") : null)}
						kind="error"
					/>
				</div>
				{(own || !isFailed && !isOwnFailed) && (
					<Skins.Section title={t("skins.own")}>
						<Skins.AddCard
							limit={isFull ? own.limit : null}
							onChoose={file => void adding.choose(file)}
						/>
						{!own && <Skins.Skeletons count={OWN_SKELETONS} />}
						{own?.skins.map((item, index) => {
							const wearable = ownSkinOf(item, isMicrosoft);
							const isWorn = wearable.id === wornId;
							return (
								<Skins.OwnCard
									key={item.id}
									skin={wearable}
									label={t("skins.own-card", { number: index + 1 })}
									isWorn={isWorn}
									onWear={next => void wear(next)}
									onChangeArms={model => void changeArms(item, model).then(isChanged => {
										if (isChanged && isWorn) void wear({ ...wearable, model });
									})}
									onDelete={() => deleting.ask(item.id)}
								/>
							);
						})}
					</Skins.Section>
				)}
				{!sections && !isFailed && (
					<Skins.Section title={t("skins.standard")}>
						<Skins.Skeletons count={GAME_SKELETONS} />
					</Skins.Section>
				)}
				{(isFailed || isOwnFailed && !own) && (
					<Skins.Failed
						onRetry={() => {
							retry();
							retryOwn();
						}}
					/>
				)}
				{sections?.map(({ title, skins }) => (
					<Skins.Section
						key={title}
						title={title ?? t("skins.standard")}
					>
						{skins.map(item => (
							<Skins.GameCard
								key={item.variants[0].id}
								skin={item}
								wornId={wornId}
								onWear={next => void wear(next)}
							/>
						))}
					</Skins.Section>
				))}
			</div>
			<AnimatePresence>
				{adding.file && (
					<Skins.AddPopup
						key="add"
						file={adding.file}
						adding={adding}
					/>
				)}
				{deleting.isAsking && (
					<Skins.DeletePopup
						key="delete"
						deleting={deleting}
					/>
				)}
			</AnimatePresence>
		</div>
	);
}

Wardrobe.displayName = "Wardrobe";

export const SkinsRoute = () => {
	const { t } = useTranslation();
	const { profile, skin, skinId, skinModel } = useAccount();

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
			{profile && (
				<Wardrobe
					key={profile.id}
					profile={profile}
					skin={skin}
					skinId={skinId}
					skinModel={skinModel}
				/>
			)}
		</section>
	);
}

SkinsRoute.displayName = "SkinsRoute";