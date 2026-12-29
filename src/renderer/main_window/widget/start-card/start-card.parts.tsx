import clsx from "clsx";
import boat from "@/assets/media/boat.webp";
import santaHat from "@/assets/media/santa-hat.webp";
import santaSack from "@/assets/media/santa-sack.webp";
import { useHoliday } from "@/renderer/main_window/context/holiday.context";
import { useHolidayPicture } from "@/renderer/main_window/hooks/holiday-picture.use";
import { holidayLook, holidayEffect } from "@/renderer/main_window/utils/holiday-look.util";
import { HolidayEffectWidget } from "@/renderer/main_window/widget/holiday-effect/holiday-effect.widget";
import styles from "@/renderer/main_window/widget/start-card/start-card.module.scss";
import { HolidayOutfit } from "@/shared/interfaces/holiday.interface";
import { holidayImage } from "@/shared/utils/holiday.util";

const GLINTS = ["first", "second", "third", "fourth", "fifth"] as const;
const FLOES = [
	{ name: "large", width: 120, height: 50 },
	{ name: "middle", width: 72, height: 30 },
	{ name: "small", width: 54, height: 22 }
] as const;
const RINGS = [
	{ name: "near", left: "M-30 640Q0 700 90 760L330 910Q375 935 420 900L560 790", right: "M790 470Q850 420 850 360" },
	{ name: "far", left: "M-80 690Q-40 760 60 820L310 970Q375 1005 440 960L590 850", right: "M850 520Q915 450 915 380" }
] as const;
const FOAM = [
	"M44 640Q120 672 200 722T364 822Q384 822 396 800Q408 816 424 800L500 716M640 545Q700 480 770 392",
	"M572 772Q620 822 694 846Q750 822 798 772"
] as const;

const Glints = () => (
	<div aria-hidden>
		{GLINTS.map(name => (
			<span
				key={name}
				className={clsx(
					styles["start-card__glint"],
					styles[`start-card__glint--${name}`]
				)}
			/>
		))}
	</div>
);

Glints.displayName = "StartCard.Glints";

const Floes = () => (
	<div aria-hidden>
		{FLOES.map(({ name, width, height }) => (
			<svg
				key={name}
				width={width}
				height={height}
				viewBox="0 0 120 50"
				className={clsx(
					styles["start-card__floe"],
					styles[`start-card__floe--${name}`]
				)}
			>
				<path
					className={styles["start-card__floe-side"]}
					d="M6 22L34 8L88 6L114 20L108 34L70 46L24 42Z"
				/>
				<path
					className={styles["start-card__floe-top"]}
					d="M6 18L34 4L88 2L114 16L104 28L68 38L24 34Z"
				/>
			</svg>
		))}
	</div>
);

Floes.displayName = "StartCard.Floes";

const Effect = () => {
	const { isPlain, effect } = holidayEffect(useHoliday(), "app-card");

	return (isPlain || effect) && (
		<div
			className={styles["start-card__effect"]}
			aria-hidden
		>
			{effect ? <HolidayEffectWidget effect={effect} /> : <div className={styles["start-card__particles"]} />}
		</div>
	);
}

Effect.displayName = "StartCard.Effect";

const OUTFIT_PICTURES = { hat: santaHat, bow: santaSack }
const LAYERS: HolidayOutfit[] = ["bow", "hat"];

const Outfit = ({ outfit, hasOwnBoat }: { outfit: HolidayOutfit; hasOwnBoat: boolean }) => {
	const holiday = useHoliday();
	const picture = useHolidayPicture(outfit);
	const { size, x, y, turn } = holidayLook(holiday).spots[outfit];

	if (picture) {
		return (
			<img
				src={picture}
				alt=""
				className={styles["start-card__own-outfit"]}
				style={{ width: `${size}%`, left: `${x}%`, top: `${y}%`, rotate: `${turn}deg` }}
			/>
		);
	}
	return !hasOwnBoat && !holidayImage(holiday, outfit) && (
		<img
			src={OUTFIT_PICTURES[outfit]}
			alt=""
			className={styles["start-card__outfit"]}
		/>
	);
}

Outfit.displayName = "StartCard.Outfit";

const Outfits = ({ hasOwnBoat }: { hasOwnBoat: boolean }) => {
	const { outfits } = holidayLook(useHoliday());
	return LAYERS.filter(outfit => outfits.includes(outfit)).map(outfit => (
		<Outfit
			key={outfit}
			outfit={outfit}
			hasOwnBoat={hasOwnBoat}
		/>
	));
}

Outfits.displayName = "StartCard.Outfits";

const Boat = ({ picture }: { picture: string | null }) => (
	<div
		className={styles["start-card__boat"]}
		aria-hidden
	>
		<svg
			viewBox="0 0 800 858"
			className={styles["start-card__shade"]}
		>
			<path d="M20 640L372 900L440 850L800 420V560L430 960H340L10 720Z" />
		</svg>
		{RINGS.map(({ name, left, right }) => (
			<svg
				key={name}
				viewBox="0 0 800 858"
				className={clsx(
					styles["start-card__ring"],
					styles[`start-card__ring--${name}`]
				)}
			>
				<path d={left} />
				<path d={right} />
			</svg>
		))}
		<img
			src={picture ?? boat}
			alt=""
			width={196}
			height={210}
			className={styles["start-card__image"]}
		/>
		<Outfits hasOwnBoat={picture !== null} />
		{!picture && (
			<svg
				viewBox="0 0 800 858"
				className={styles["start-card__foam"]}
			>
				{FOAM.map(line => (
					<path
						key={line}
						d={line}
					/>
				))}
			</svg>
		)}
	</div>
);

Boat.displayName = "StartCard.Boat";

export const StartCard = { Glints, Floes, Effect, Boat }