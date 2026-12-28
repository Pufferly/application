import clsx from "clsx";
import styles from "@/shared/widget/linear-progress/linear-progress.module.scss";

interface LinearProgressWidgetProps {
	value: number | null;
	max: number;
	tone?: "accent" | "warm";
	isSlow?: boolean;
	label?: string;
	valueText?: string;
	className?: string;
}

export const LinearProgressWidget = ({ value, max, tone = "accent", isSlow = false, label, valueText, className }: LinearProgressWidgetProps) => {
	const shown = value === null ? undefined : Math.min(Math.max(value, 0), max);

	return (
		<div
			className={clsx(
				styles["linear-progress"],
				className
			)}
			role="progressbar"
			aria-label={label}
			aria-valuemin={0}
			aria-valuemax={max}
			aria-valuenow={shown}
			aria-valuetext={valueText}
		>
			<div
				className={clsx(
					styles["linear-progress__indicator"],
					{
						[styles["linear-progress__indicator--endless"]]: shown === undefined,
						[styles["linear-progress__indicator--slow"]]: isSlow,
						[styles["linear-progress__indicator--warm"]]: tone === "warm"
					}
				)}
				style={shown === undefined ? undefined : { width: `${shown / max * 100}%` }}
			/>
		</div>
	);
}