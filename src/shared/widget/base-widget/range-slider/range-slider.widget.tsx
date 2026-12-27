import { CSSProperties } from "react";
import styles from "@/shared/widget/base-widget/range-slider/range-slider.module.scss";

interface RangeSliderWidgetProps {
	label: string;
	value: number;
	valueText: string;
	min: number;
	max: number;
	step: number;
	isDisabled?: boolean;
	onChange: (value: number) => void;
}

export const RangeSliderWidget = ({ label, value, valueText, min, max, step, isDisabled = false, onChange }: RangeSliderWidgetProps) => (
	<input
		type="range"
		className={styles["range-slider"]}
		min={min}
		max={max}
		step={step}
		value={value}
		disabled={isDisabled}
		aria-label={label}
		aria-valuetext={valueText}
		style={{ "--fill": `${max > min ? (value - min) / (max - min) * 100 : 100}%` } as CSSProperties}
		onChange={({ target }) => onChange(Number(target.value))}
	/>
);

RangeSliderWidget.displayName = "RangeSliderWidget";