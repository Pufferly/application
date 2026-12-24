import styles from "@/renderer/main_window/widget/snowfall/snowfall.module.scss";

const FLAKES = Array.from({ length: 14 }, (_item, index) => index);

export const SnowfallWidget = () => (
	<div className={styles["snowfall"]}>
		{FLAKES.map(index => (
			<span
				key={index}
				className={styles["snowfall__flake"]}
			/>
		))}
	</div>
);

SnowfallWidget.displayName = "SnowfallWidget";