import styles from "@/shared/widget/page-progress/page-progress.module.scss";

interface PageProgressWidgetProps {
	value: number;
	label: string;
}

export const PageProgressWidget = ({ value, label }: PageProgressWidgetProps) => (
	<div
		role="progressbar"
		aria-label={label}
		aria-valuemin={0}
		aria-valuemax={100}
		aria-valuenow={value}
		className={styles["page-progress"]}
	>
		<div
			className={styles["page-progress__line"]}
			data-done={value === 100 || undefined}
			style={{ transform: `scaleX(${value / 100})` }}
		/>
	</div>
);

PageProgressWidget.displayName = "PageProgressWidget";