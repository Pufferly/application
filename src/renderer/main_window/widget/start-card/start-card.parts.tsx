import clsx from "clsx";
import boat from "@/assets/media/boat.webp";
import styles from "@/renderer/main_window/widget/start-card/start-card.module.scss";

const GLINTS = ["first", "second", "third", "fourth", "fifth"] as const;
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

const Boat = () => (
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
			src={boat}
			alt=""
			width={196}
			height={210}
			className={styles["start-card__image"]}
		/>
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
	</div>
);

Boat.displayName = "StartCard.Boat";

export const StartCard = { Glints, Boat }