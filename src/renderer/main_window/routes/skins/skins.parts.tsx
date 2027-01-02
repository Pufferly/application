import type { SkinModel } from "@pufferly/skin-viewer";
import clsx from "clsx";
import { ChangeEvent, PropsWithChildren, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { HideIcon, PlusIcon, ShirtIcon } from "@/assets/icons/iconly/bold";
import { DeleteIcon } from "@/assets/icons/iconly/bulk";
import { useArmsFit } from "@/renderer/main_window/hooks/arms-fit.use";
import { useCardFlip } from "@/renderer/main_window/hooks/card-flip.use";
import { useOfflineReason } from "@/renderer/main_window/hooks/offline-reason.use";
import { useSkinAdd } from "@/renderer/main_window/hooks/skin-add.use";
import { useSkinPreview } from "@/renderer/main_window/hooks/skin-preview.use";
import { useTextureDelete } from "@/renderer/main_window/hooks/texture-delete.use";
import { Cape } from "@/renderer/main_window/interfaces/capes.interface";
import { GameSkin, SkinFile, WearableSkin } from "@/renderer/main_window/interfaces/skins.interface";
import styles from "@/renderer/main_window/routes/skins/skins.module.scss";
import { gameSkinOf, otherArmsOf } from "@/renderer/main_window/utils/skins.util";
import { EmptyStateWidget } from "@/renderer/main_window/widget/empty-state/empty-state.widget";
import { PopupWidget } from "@/renderer/main_window/widget/popup/popup.widget";
import { ButtonWidget, TooltipWidget } from "@/shared/widget";
import { LoaderSpinnerWidget } from "@/shared/widget/primitive/loader-spinner.widget";

const ARMS: SkinModel[] = ["classic", "slim"];

interface SectionProps {
	title: string;
	text?: string;
}

const Section = ({ title, text, children }: PropsWithChildren<SectionProps>) => (
	<section className={styles["skins__section"]}>
		<h2 className={styles["skins__section-title"]}>{title}</h2>
		{text && <p className={styles["skins__section-text"]}>{text}</p>}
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

interface CardProps {
	label: string;
	isWorn: boolean;
	className?: string;
	onPress: () => void;
}

const Card = ({ label, isWorn, className, onPress, children }: PropsWithChildren<CardProps>) => {
	const offlineReason = useOfflineReason();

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
				},
				className
			)}
			onClick={() => {
				if (!offlineReason) onPress();
			}}
		>
			{children}
		</button>
	);

	return offlineReason ? (
		<TooltipWidget
			text={offlineReason}
			isWide
		>
			{card}
		</TooltipWidget>
	) : card;
}

Card.displayName = "Skins.Card";

interface FrameProps {
	skin: WearableSkin;
	label: string;
	isWorn: boolean;
	onWear: (skin: WearableSkin) => void;
}

const Frame = ({ skin, label, isWorn, onWear, children }: PropsWithChildren<FrameProps>) => {
	const { isFlipping, onMouseEnter, onMouseLeave } = useCardFlip();
	const preview = useSkinPreview(skin);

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
			<Card
				label={label}
				isWorn={isWorn}
				onPress={() => onWear(skin)}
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
			</Card>
			{children}
		</li>
	);
}

Frame.displayName = "Skins.Frame";

const Name = ({ children }: { children: string }) => (
	<span
		aria-hidden
		className={styles["skins__name"]}
	>
		{children}
	</span>
);

Name.displayName = "Skins.Name";

interface DeleteProps {
	label: string;
	wornReason?: string;
	onPress: () => void;
}

const Delete = ({ label, wornReason, onPress }: DeleteProps) => {
	const offlineReason = useOfflineReason();
	const reason = offlineReason ?? wornReason;

	return (
		<span className={styles["skins__delete"]}>
			<TooltipWidget text={reason ?? label}>
				<button
					type="button"
					aria-label={label}
					aria-disabled={reason !== undefined}
					className={styles["skins__delete-button"]}
					onClick={() => {
						if (!reason) onPress();
					}}
				>
					<DeleteIcon size={18} />
				</button>
			</TooltipWidget>
		</span>
	);
}

Delete.displayName = "Skins.Delete";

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
			<Name>{name}</Name>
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

	return (
		<Frame {...frame}>
			<Arms
				model={model}
				reason={offlineReason ?? armsReason}
				onChange={() => onChangeArms(other)}
			/>
			<Delete
				label={t("skins.delete.label")}
				wornReason={isWorn ? t("skins.delete.worn") : undefined}
				onPress={onDelete}
			/>
		</Frame>
	);
}

OwnCard.displayName = "Skins.OwnCard";

interface CapeCardProps {
	cape: Cape;
	label: string;
	isWorn: boolean;
	onWear: () => void;
	onDelete?: () => void;
}

const CapeCard = ({ cape: { name, image }, label, isWorn, onWear, onDelete }: CapeCardProps) => {
	const { t } = useTranslation();

	return (
		<li className={styles["skins__item"]}>
			<Card
				label={label}
				isWorn={isWorn}
				onPress={onWear}
			>
				<span className={styles["skins__cape"]}>
					<img
						src={image}
						alt=""
						draggable={false}
						className={styles["skins__cape-image"]}
					/>
				</span>
			</Card>
			{name && <Name>{name}</Name>}
			{onDelete && (
				<Delete
					label={t("skins.capes.delete.label")}
					wornReason={isWorn ? t("skins.capes.delete.worn") : undefined}
					onPress={onDelete}
				/>
			)}
		</li>
	);
}

CapeCard.displayName = "Skins.CapeCard";

const NoCapeCard = ({ isWorn, onWear }: { isWorn: boolean; onWear: () => void }) => {
	const { t } = useTranslation();
	const label = t("skins.capes.none");

	return (
		<li className={styles["skins__item"]}>
			<Card
				label={label}
				isWorn={isWorn}
				className={styles["skins__card--text"]}
				onPress={onWear}
			>
				<HideIcon size={24} />
				{label}
			</Card>
		</li>
	);
}

NoCapeCard.displayName = "Skins.NoCapeCard";

interface AddCardProps {
	label: string;
	hint: string;
	fullReason?: string;
	isLoading?: boolean;
	onChoose: (file: File) => void;
}

const AddCard = ({ label, hint, fullReason, isLoading = false, onChoose }: AddCardProps) => {
	const inputRef = useRef<HTMLInputElement>(null);
	const offlineReason = useOfflineReason();
	const reason = offlineReason ?? fullReason;

	const chooseFile = ({ target }: ChangeEvent<HTMLInputElement>) => {
		const file = target.files?.[0];
		target.value = "";
		if (file) onChoose(file);
	}

	return (
		<li className={styles["skins__item"]}>
			<TooltipWidget
				text={reason ?? hint}
				isWide
			>
				<button
					type="button"
					aria-disabled={reason !== undefined}
					aria-busy={isLoading}
					className={clsx(
						styles["skins__card"],
						styles["skins__card--text"]
					)}
					onClick={() => {
						if (!reason && !isLoading) inputRef.current?.click();
					}}
				>
					{isLoading ? (
						<LoaderSpinnerWidget
							size={24}
							width={3}
						/>
					) : (
						<>
							<PlusIcon size={24} />
							{label}
						</>
					)}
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
						icon={PlusIcon}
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

interface DeletePopupProps {
	title: string;
	text: string;
	deleting: ReturnType<typeof useTextureDelete>;
}

const DeletePopup = ({ title, text, deleting: { error, isDeleting, close, remove } }: DeletePopupProps) => {
	const { t } = useTranslation();
	const offlineReason = useOfflineReason();

	return (
		<PopupWidget
			title={title}
			text={error ?? text}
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

interface FailedProps {
	title: string;
	text?: string;
	onRetry: () => void;
}

const Failed = ({ title, text, onRetry }: FailedProps) => {
	const { t } = useTranslation();
	const offlineReason = useOfflineReason();

	return (
		<EmptyStateWidget
			icon={ShirtIcon}
			title={title}
			text={offlineReason ?? text ?? t("skins.list-failed.text")}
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

export const Skins = { Section, Skeletons, GameCard, OwnCard, CapeCard, NoCapeCard, AddCard, AddPopup, DeletePopup, Failed }