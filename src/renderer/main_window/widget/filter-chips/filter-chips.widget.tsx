import clsx from "clsx";
import styles from "@/renderer/main_window/widget/filter-chips/filter-chips.module.scss";
import { WholePixelText } from "@/shared/widget";

interface FilterChipsWidgetProps<T extends string> {
	label: string;
	chips: { name: T; text: string; color?: string }[];
	selected: T;
	className?: string;
	onSelect: (name: T) => void;
}

export const FilterChipsWidget = <T extends string>({ label, chips, selected, className, onSelect }: FilterChipsWidgetProps<T>) => (
	<div
		role="group"
		aria-label={label}
		className={clsx(
			styles["filter-chips"],
			className
		)}
	>
		{chips.map(({ name, text, color }) => (
			<button
				key={name}
				type="button"
				aria-pressed={name === selected}
				className={clsx(
					styles["filter-chips__chip"],
					{
						[styles["filter-chips__chip--selected"]]: name === selected
					}
				)}
				onClick={() => onSelect(name)}
			>
				{color && (
					<span
						className={styles["filter-chips__dot"]}
						style={{ backgroundColor: color }}
					/>
				)}
				<WholePixelText>{text}</WholePixelText>
			</button>
		))}
	</div>
);

FilterChipsWidget.displayName = "FilterChipsWidget";