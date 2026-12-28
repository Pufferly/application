import { useTranslation } from "react-i18next";
import { useCapeWardrobe } from "@/renderer/main_window/hooks/cape-wardrobe.use";
import { useSkinWardrobe } from "@/renderer/main_window/hooks/skin-wardrobe.use";
import { Skins } from "@/renderer/main_window/routes/skins/skins.parts";
import { ownSkinOf } from "@/renderer/main_window/utils/skins.util";

const GAME_SKELETONS = 9;
const OWN_SKELETONS = 2;

type SkinWardrobe = ReturnType<typeof useSkinWardrobe>;

const OwnSkins = ({ wardrobe: { own: { own, changeArms }, adding, deleting, shown, isMicrosoft, wear } }: { wardrobe: SkinWardrobe }) => {
	const { t } = useTranslation();
	const isFull = own !== null && own.skins.length >= own.limit;

	return (
		<Skins.Section title={t("skins.own")}>
			<Skins.AddCard
				label={t("skins.add.label")}
				hint={t("skins.add.hint")}
				fullReason={isFull ? t("skins.add.full", { limit: own.limit }) : undefined}
				onChoose={file => void adding.choose(file)}
			/>
			{!own && <Skins.Skeletons count={OWN_SKELETONS} />}
			{own?.skins.map((item, index) => {
				const wearable = ownSkinOf(item, isMicrosoft);
				const isWorn = wearable.id === shown.id;
				return (
					<Skins.OwnCard
						key={item.id}
						skin={wearable}
						label={t("skins.own-card", { number: index + 1 })}
						isWorn={isWorn}
						onWear={wear}
						onChangeArms={model => void changeArms(item, model).then(isChanged => {
							if (isChanged && isWorn) wear({ ...wearable, model });
						})}
						onDelete={() => deleting.ask(item.id)}
					/>
				);
			})}
		</Skins.Section>
	);
}

OwnSkins.displayName = "Lists.OwnSkins";

const AllSkins = ({ wardrobe }: { wardrobe: SkinWardrobe }) => {
	const { t } = useTranslation();
	const { game: { sections, isFailed }, own, shown, wear, retry } = wardrobe;
	const isOwnMissing = own.isFailed && !own.own;

	return (
		<>
			{(own.own || !isFailed && !own.isFailed) && <OwnSkins wardrobe={wardrobe} />}
			{!sections && !isFailed && (
				<Skins.Section title={t("skins.standard")}>
					<Skins.Skeletons count={GAME_SKELETONS} />
				</Skins.Section>
			)}
			{(isFailed || isOwnMissing) && (
				<Skins.Failed
					title={t("skins.list-failed.title")}
					onRetry={retry}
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
							wornId={shown.id}
							onWear={wear}
						/>
					))}
				</Skins.Section>
			))}
		</>
	);
}

AllSkins.displayName = "Lists.AllSkins";

const Capes = ({ wardrobe }: { wardrobe: ReturnType<typeof useCapeWardrobe> }) => {
	const { t } = useTranslation();
	const { list, worn, problem, isAdding, deleting, wear, add, retry } = wardrobe;
	const isOwn = list !== null && list.limit !== null;
	const isFull = isOwn && list.capes.length >= list.limit!;

	if (problem) {
		return (
			<Skins.Failed
				title={t("skins.capes.failed")}
				text={problem}
				onRetry={retry}
			/>
		);
	}

	return (
		<Skins.Section
			title={t(list && !isOwn ? "skins.capes.minecraft" : "skins.capes.own")}
			text={list && !isOwn && list.capes.length === 0 ? t("skins.capes.empty") : undefined}
		>
			{isOwn && (
				<Skins.AddCard
					label={t("skins.capes.add.label")}
					hint={t("skins.capes.add.hint")}
					fullReason={isFull ? t("skins.capes.add.full", { limit: list.limit }) : undefined}
					isLoading={isAdding}
					onChoose={file => void add(file)}
				/>
			)}
			{!list && <Skins.Skeletons count={OWN_SKELETONS} />}
			{list && (
				<Skins.NoCapeCard
					isWorn={worn === null}
					onWear={() => wear(null)}
				/>
			)}
			{list?.capes.map((cape, index) => (
				<Skins.CapeCard
					key={cape.id}
					cape={cape}
					label={cape.name ?? t("skins.capes.card", { number: index + 1 })}
					isWorn={cape.id === worn?.id}
					onWear={() => wear(cape)}
					onDelete={isOwn ? () => deleting.ask(cape.id) : undefined}
				/>
			))}
		</Skins.Section>
	);
}

Capes.displayName = "Lists.Capes";

export const Lists = { OwnSkins, AllSkins, Capes }