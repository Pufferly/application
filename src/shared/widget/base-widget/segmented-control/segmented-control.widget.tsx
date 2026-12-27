import clsx from "clsx";
import { CSSProperties, KeyboardEvent, useRef } from "react";
import styles from "@/shared/widget/base-widget/segmented-control/segmented-control.module.scss";

const STEPS: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }

interface SegmentedControlWidgetProps<Value extends string> {
	label: string;
	options: { value: Value; label: string }[];
	value: Value;
	onChange: (value: Value) => void;
}

export const SegmentedControlWidget = <Value extends string>({ label, options, value, onChange }: SegmentedControlWidgetProps<Value>) => {
	const ref = useRef<HTMLDivElement>(null);
	const activeIndex = options.findIndex(option => option.value === value);

	const onKeyDown = (event: KeyboardEvent) => {
		const step = STEPS[event.key];
		if (!step) return;
		event.preventDefault();
		const next = (activeIndex + step + options.length) % options.length;
		onChange(options[next].value);
		ref.current?.querySelectorAll<HTMLElement>("[role=radio]")[next]?.focus();
	}

	return (
		<div
			ref={ref}
			role="radiogroup"
			aria-label={label}
			className={styles["segmented-control"]}
			style={{ "--count": options.length, "--active": activeIndex } as CSSProperties}
			onKeyDown={onKeyDown}
		>
			<span className={styles["segmented-control__indicator"]} />
			{options.map(option => (
				<button
					key={option.value}
					type="button"
					role="radio"
					aria-checked={option.value === value}
					tabIndex={option.value === value ? 0 : -1}
					className={clsx(
						styles["segmented-control__option"],
						{
							[styles["segmented-control__option--active"]]: option.value === value
						}
					)}
					onClick={() => onChange(option.value)}
				>
					{option.label}
				</button>
			))}
		</div>
	);
}

SegmentedControlWidget.displayName = "SegmentedControlWidget";