import clsx from "clsx";
import styles from "@/renderer/main_window/widget/filter-chips/filter-chips.module.scss";
import { TooltipWidget, WholePixelText } from "@/shared/widget";

interface FilterChipsWidgetProps<T extends string> {
	label: string;
	chips: { name: T; text: string; color?: string; disabledReason?: string }[];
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
		{chips.map(({ name, text, color, disabledReason }) => {
			const chip = (
				<button
					key={name}
					type="button"
					aria-pressed={name === selected}
					aria-disabled={disabledReason !== undefined}
					className={clsx(
						styles["filter-chips__chip"],
						{
							[styles["filter-chips__chip--selected"]]: name === selected
						}
					)}
					onClick={disabledReason === undefined ? () => onSelect(name) : undefined}
				>
					{color && (
						<span
							className={styles["filter-chips__dot"]}
							style={{ backgroundColor: color }}
						/>
					)}
					<WholePixelText>{text}</WholePixelText>
				</button>
			);
			return disabledReason === undefined ? chip : (
				<TooltipWidget
					key={name}
					text={disabledReason}
				>
					{chip}
				</TooltipWidget>
			);
		})}
	</div>
);

FilterChipsWidget.displayName = "FilterChipsWidget";