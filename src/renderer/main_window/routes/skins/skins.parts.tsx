import clsx from "clsx";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ShirtIcon } from "@/assets/icons/iconly/bold";
import { useCardFlip } from "@/renderer/main_window/hooks/card-flip.use";
import { useOfflineReason } from "@/renderer/main_window/hooks/offline-reason.use";
import { useSkinPreview } from "@/renderer/main_window/hooks/skin-preview.use";
import { GameSkin, SkinSection, SkinVariant } from "@/renderer/main_window/interfaces/skins.interface";
import styles from "@/renderer/main_window/routes/skins/skins.module.scss";
import { EmptyStateWidget } from "@/renderer/main_window/widget/empty-state/empty-state.widget";
import { ButtonWidget, TooltipWidget } from "@/shared/widget";

const SKELETONS = 9;

interface WearProps {
	wornId: string | null;
	onWear: (skin: SkinVariant) => void;
}

interface CardProps extends WearProps {
	skin: GameSkin;
}

const Card = ({ skin: { name, variants }, wornId, onWear }: CardProps) => {
	const { t } = useTranslation();
	const offlineReason = useOfflineReason();
	const [shownId, setShownId] = useState(variants[0].id);
	const { isFlipping, onMouseEnter, onMouseLeave } = useCardFlip();
	const worn = variants.find(({ id }) => id === wornId);
	const shown = worn ?? variants.find(({ id }) => id === shownId) ?? variants[0];
	const other = variants.find(({ id }) => id !== shown.id);
	const preview = useSkinPreview(shown);

	const changeArms = (skin: SkinVariant) => {
		if (worn && offlineReason) return;
		setShownId(skin.id);
		if (worn) onWear(skin);
	}

	const card = (
		<button
			type="button"
			aria-label={name}
			aria-pressed={worn !== undefined}
			aria-disabled={offlineReason !== undefined}
			className={clsx(
				styles["skins__card"],
				{
					[styles["skins__card--worn"]]: worn
				}
			)}
			onClick={() => {
				if (!offlineReason) onWear(shown);
			}}
		>
			{preview && (
				<span className={styles["skins__picture"]}>
					<img
						src={preview.front}
						alt=""
						draggable={false}
						className={styles["skins__side"]}
					/>
					<img
						src={preview.back}
						alt=""
						draggable={false}
						className={clsx(
							styles["skins__side"],
							styles["skins__side--back"]
						)}
					/>
				</span>
			)}
		</button>
	);

	return (
		<li
			className={clsx(
				styles["skins__item"],
				{
					[styles["skins__item--flipping"]]: isFlipping
				}
			)}
			onMouseEnter={onMouseEnter}
			onMouseLeave={onMouseLeave}
		>
			{offlineReason ? (
				<TooltipWidget
					text={offlineReason}
					isWide
				>
					{card}
				</TooltipWidget>
			) : card}
			<span
				aria-hidden
				className={styles["skins__name"]}
			>
				{name}
			</span>
			{other && (
				<span className={styles["skins__arms"]}>
					<TooltipWidget text={worn && offlineReason ? offlineReason : t("skins.arms.change")}>
						<button
							type="button"
							aria-disabled={worn !== undefined && offlineReason !== undefined}
							className={styles["skins__arms-button"]}
							onClick={() => changeArms(other)}
						>
							{t(`skins.arms.${shown.model}`)}
						</button>
					</TooltipWidget>
				</span>
			)}
		</li>
	);
}

Card.displayName = "Skins.Card";

interface SectionProps extends WearProps {
	section: SkinSection;
}

const Section = ({ section: { title, skins }, wornId, onWear }: SectionProps) => {
	const { t } = useTranslation();

	return (
		<section className={styles["skins__section"]}>
			<h2 className={styles["skins__section-title"]}>{title ?? t("skins.standard")}</h2>
			<ul className={styles["skins__cards"]}>
				{skins.map(skin => (
					<Card
						key={skin.variants[0].id}
						skin={skin}
						wornId={wornId}
						onWear={onWear}
					/>
				))}
			</ul>
		</section>
	);
}

Section.displayName = "Skins.Section";

const Skeletons = () => {
	const { t } = useTranslation();

	return (
		<section
			aria-busy
			className={styles["skins__section"]}
		>
			<h2 className={styles["skins__section-title"]}>{t("skins.standard")}</h2>
			<div className={styles["skins__cards"]}>
				{Array.from({ length: SKELETONS }, (_, index) => (
					<span
						key={index}
						className={styles["skins__card"]}
					/>
				))}
			</div>
		</section>
	);
}

Skeletons.displayName = "Skins.Skeletons";

const Failed = ({ onRetry }: { onRetry: () => void }) => {
	const { t } = useTranslation();
	const offlineReason = useOfflineReason();

	return (
		<EmptyStateWidget
			icon={ShirtIcon}
			title={t("skins.list-failed.title")}
			text={offlineReason ?? t("skins.list-failed.text")}
		>
			<ButtonWidget
				text={t("skins.list-failed.retry")}
				variant="primary"
				onPress={onRetry}
			/>
		</EmptyStateWidget>
	);
}

Failed.displayName = "Skins.Failed";

export const Skins = { Section, Skeletons, Failed }