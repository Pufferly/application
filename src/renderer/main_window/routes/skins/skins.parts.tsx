import type { SkinModel } from "@pufferly/skin-viewer";
import clsx from "clsx";
import { ChangeEvent, PropsWithChildren, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { PlusIcon, ShirtIcon } from "@/assets/icons/iconly/bold";
import { DeleteIcon } from "@/assets/icons/iconly/bulk";
import { useArmsFit } from "@/renderer/main_window/hooks/arms-fit.use";
import { useCardFlip } from "@/renderer/main_window/hooks/card-flip.use";
import { useOfflineReason } from "@/renderer/main_window/hooks/offline-reason.use";
import { useSkinAdd } from "@/renderer/main_window/hooks/skin-add.use";
import { useSkinDelete } from "@/renderer/main_window/hooks/skin-delete.use";
import { useSkinPreview } from "@/renderer/main_window/hooks/skin-preview.use";
import { GameSkin, SkinFile, WearableSkin } from "@/renderer/main_window/interfaces/skins.interface";
import styles from "@/renderer/main_window/routes/skins/skins.module.scss";
import { gameSkinOf, otherArmsOf } from "@/renderer/main_window/utils/skins.util";
import { EmptyStateWidget } from "@/renderer/main_window/widget/empty-state/empty-state.widget";
import { PopupWidget } from "@/renderer/main_window/widget/popup/popup.widget";
import { ButtonWidget, TooltipWidget } from "@/shared/widget";

const ARMS: SkinModel[] = ["classic", "slim"];

const Section = ({ title, children }: PropsWithChildren<{ title: string }>) => (
	<section className={styles["skins__section"]}>
		<h2 className={styles["skins__section-title"]}>{title}</h2>
		<ul className={styles["skins__cards"]}>{children}</ul>
	</section>
);

Section.displayName = "Skins.Section";

const Skeletons = ({ count }: { count: number }) => Array.from({ length: count }, (_, index) => (
	<li
		key={index}
		aria-hidden
		className={styles["skins__card"]}
	/>
));

Skeletons.displayName = "Skins.Skeletons";

interface FrameProps {
	skin: WearableSkin;
	label: string;
	isWorn: boolean;
	onWear: (skin: WearableSkin) => void;
}

const Frame = ({ skin, label, isWorn, onWear, children }: PropsWithChildren<FrameProps>) => {
	const offlineReason = useOfflineReason();
	const { isFlipping, onMouseEnter, onMouseLeave } = useCardFlip();
	const preview = useSkinPreview(skin);

	const card = (
		<button
			type="button"
			aria-label={label}
			aria-pressed={isWorn}
			aria-disabled={offlineReason !== undefined}
			className={clsx(
				styles["skins__card"],
				{
					[styles["skins__card--worn"]]: isWorn
				}
			)}
			onClick={() => {
				if (!offlineReason) onWear(skin);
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
			{children}
		</li>
	);
}

Frame.displayName = "Skins.Frame";

interface ArmsProps {
	model: SkinModel;
	reason?: string;
	onChange: () => void;
}

const Arms = ({ model, reason, onChange }: ArmsProps) => {
	const { t } = useTranslation();

	return (
		<span className={styles["skins__arms"]}>
			<TooltipWidget text={reason ?? t("skins.arms.change")}>
				<button
					type="button"
					aria-disabled={reason !== undefined}
					className={styles["skins__arms-button"]}
					onClick={() => {
						if (!reason) onChange();
					}}
				>
					{t(`skins.arms.${model}`)}
				</button>
			</TooltipWidget>
		</span>
	);
}

Arms.displayName = "Skins.Arms";

interface GameCardProps {
	skin: GameSkin;
	wornId: string | null;
	onWear: (skin: WearableSkin) => void;
}

const GameCard = ({ skin: { name, variants }, wornId, onWear }: GameCardProps) => {
	const offlineReason = useOfflineReason();
	const [shownId, setShownId] = useState(variants[0].id);
	const worn = variants.find(({ id }) => id === wornId);
	const shown = worn ?? variants.find(({ id }) => id === shownId) ?? variants[0];
	const other = variants.find(({ id }) => id !== shown.id);

	return (
		<Frame
			skin={gameSkinOf(shown)}
			label={name}
			isWorn={worn !== undefined}
			onWear={onWear}
		>
			<span
				aria-hidden
				className={styles["skins__name"]}
			>
				{name}
			</span>
			{other && (
				<Arms
					model={shown.model}
					reason={worn && offlineReason}
					onChange={() => {
						setShownId(other.id);
						if (worn) onWear(gameSkinOf(other));
					}}
				/>
			)}
		</Frame>
	);
}

GameCard.displayName = "Skins.GameCard";

interface OwnCardProps extends FrameProps {
	onChangeArms: (model: SkinModel) => void;
	onDelete: () => void;
}

const OwnCard = ({ onChangeArms, onDelete, ...frame }: OwnCardProps) => {
	const { t } = useTranslation();
	const offlineReason = useOfflineReason();
	const { skin: { ownId, model, url }, isWorn } = frame;
	const fit = useArmsFit(`own:${ownId}`, url);
	const other = otherArmsOf(model);
	const armsReason = fit && !fit[other] ? t(`skins.arms.not-fit.${other}`) : undefined;
	const deleteReason = offlineReason ?? (isWorn ? t("skins.delete.worn") : undefined);

	return (
		<Frame {...frame}>
			<Arms
				model={model}
				reason={offlineReason ?? armsReason}
				onChange={() => onChangeArms(other)}
			/>
			<span className={styles["skins__delete"]}>
				<TooltipWidget text={deleteReason ?? t("skins.delete.label")}>
					<button
						type="button"
						aria-label={t("skins.delete.label")}
						aria-disabled={deleteReason !== undefined}
						className={styles["skins__delete-button"]}
						onClick={() => {
							if (!deleteReason) onDelete();
						}}
					>
						<DeleteIcon size={18} />
					</button>
				</TooltipWidget>
			</span>
		</Frame>
	);
}

OwnCard.displayName = "Skins.OwnCard";

interface AddCardProps {
	limit: number | null;
	onChoose: (file: File) => void;
}

const AddCard = ({ limit, onChoose }: AddCardProps) => {
	const { t } = useTranslation();
	const inputRef = useRef<HTMLInputElement>(null);
	const offlineReason = useOfflineReason();
	const reason = offlineReason ?? (limit === null ? undefined : t("skins.add.full", { limit }));

	const chooseFile = ({ target }: ChangeEvent<HTMLInputElement>) => {
		const file = target.files?.[0];
		target.value = "";
		if (file) onChoose(file);
	}

	return (
		<li className={styles["skins__item"]}>
			<TooltipWidget
				text={reason ?? t("skins.add.hint")}
				isWide
			>
				<button
					type="button"
					aria-disabled={reason !== undefined}
					className={clsx(
						styles["skins__card"],
						styles["skins__card--add"]
					)}
					onClick={() => {
						if (!reason) inputRef.current?.click();
					}}
				>
					<PlusIcon size={24} />
					{t("skins.add.label")}
				</button>
			</TooltipWidget>
			<input
				ref={inputRef}
				type="file"
				accept="image/png"
				hidden
				onChange={chooseFile}
			/>
		</li>
	);
}

AddCard.displayName = "Skins.AddCard";

interface ArmsChoiceProps {
	file: SkinFile;
	model: SkinModel;
	isSelected: boolean;
	onSelect: (model: SkinModel) => void;
}

const ArmsChoice = ({ file: { key, url, fit }, model, isSelected, onSelect }: ArmsChoiceProps) => {
	const { t } = useTranslation();
	const preview = useSkinPreview({ id: key, model, url });
	const isFitting = fit[model];

	const choice = (
		<button
			type="button"
			aria-pressed={isSelected}
			aria-disabled={!isFitting}
			className={clsx(
				styles["skins__choice-card"],
				{
					[styles["skins__choice-card--selected"]]: isSelected
				}
			)}
			onClick={() => {
				if (isFitting) onSelect(model);
			}}
		>
			<span className={styles["skins__choice-picture"]}>
				{preview && (
					<img
						src={preview.front}
						alt=""
						draggable={false}
						className={styles["skins__side"]}
					/>
				)}
			</span>
			{t(`skins.arms.${model}`)}
		</button>
	);

	return isFitting ? choice : (
		<TooltipWidget
			text={t(`skins.arms.not-fit.${model}`)}
			isWide
		>
			{choice}
		</TooltipWidget>
	);
}

ArmsChoice.displayName = "Skins.ArmsChoice";

const AddPopup = ({ file, adding }: { file: SkinFile; adding: ReturnType<typeof useSkinAdd> }) => {
	const { t } = useTranslation();
	const offlineReason = useOfflineReason();
	const { model, error, isAdding, setModel, close, add } = adding;

	return (
		<PopupWidget
			title={t("skins.add.title")}
			text={error ?? t("skins.add.text")}
			actions={
				<>
					<ButtonWidget
						text={t("skins.add.cancel")}
						variant="secondary"
						onPress={close}
					/>
					<ButtonWidget
						text={t("skins.add.agree")}
						variant="primary"
						disabledReason={offlineReason}
						isLoading={isAdding}
						onPress={() => void add()}
					/>
				</>
			}
			onClose={close}
		>
			<div className={styles["skins__choices"]}>
				{ARMS.map(arms => (
					<ArmsChoice
						key={arms}
						file={file}
						model={arms}
						isSelected={arms === model}
						onSelect={setModel}
					/>
				))}
			</div>
		</PopupWidget>
	);
}

AddPopup.displayName = "Skins.AddPopup";

const DeletePopup = ({ deleting: { error, isDeleting, close, remove } }: { deleting: ReturnType<typeof useSkinDelete> }) => {
	const { t } = useTranslation();
	const offlineReason = useOfflineReason();

	return (
		<PopupWidget
			title={t("skins.delete.title")}
			text={error ?? t("skins.delete.text")}
			actions={
				<>
					<ButtonWidget
						text={t("skins.delete.cancel")}
						variant="secondary"
						onPress={close}
					/>
					<ButtonWidget
						text={t("skins.delete.agree")}
						variant="danger"
						icon={DeleteIcon}
						disabledReason={offlineReason}
						isLoading={isDeleting}
						onPress={() => void remove()}
					/>
				</>
			}
			onClose={close}
		/>
	);
}

DeletePopup.displayName = "Skins.DeletePopup";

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

export const Skins = { Section, Skeletons, GameCard, OwnCard, AddCard, AddPopup, DeletePopup, Failed }