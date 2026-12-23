import styles from "@/shared/widget/primitive/loader-spinner.module.scss";

export const LoaderSpinnerWidget = ({ size, width }: { size: number; width: number }) => {
	const center = size / 2;
	const radius = center - width / 2 - 1;
	const quarter = Math.PI * radius / 2;

	return (
		<svg
			width={size}
			height={size}
			viewBox={`0 0 ${size} ${size}`}
			aria-hidden
		>
			<circle
				cx={center}
				cy={center}
				r={radius}
				fill="none"
				strokeWidth={width}
				strokeDasharray={`${quarter * 3} ${quarter}`}
				className={styles["loader-spinner__circle"]}
			/>
		</svg>
	);
}

LoaderSpinnerWidget.displayName = "LoaderSpinnerWidget";