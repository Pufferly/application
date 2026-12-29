import styles from "@/renderer/main_window/widget/holiday-particles/holiday-particles.module.scss";

const PARTICLES = Array.from({ length: 14 }, (_item, index) => index);

export const HolidayParticlesWidget = () => (
	<div className={styles["holiday-particles"]}>
		{PARTICLES.map(index => (
			<span
				key={index}
				className={styles["holiday-particles__item"]}
			/>
		))}
	</div>
);

HolidayParticlesWidget.displayName = "HolidayParticlesWidget";