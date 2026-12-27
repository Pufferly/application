import clsx from "clsx";
import { KeyboardEvent, useLayoutEffect, useRef, useState } from "react";
import styles from "@/shared/widget/base-widget/tabs/tabs.module.scss";
import { WholePixelText } from "@/shared/widget/primitive/whole-pixel-text.widget";

const STEPS: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1 }

interface TabsWidgetProps<Value extends string> {
	label: string;
	tabs: { value: Value; label: string; count?: number }[];
	value: Value;
	onChange: (value: Value) => void;
}

export const TabsWidget = <Value extends string>({ label, tabs, value, onChange }: TabsWidgetProps<Value>) => {
	const ref = useRef<HTMLDivElement>(null);
	const [indicator, setIndicator] = useState<{ left: number; width: number } | null>(null);

	useLayoutEffect(() => {
		const list = ref.current;
		if (!list) return;
		const measure = () => {
			const active = list.querySelector<HTMLElement>("[aria-selected=true]");
			if (active) setIndicator({ left: active.offsetLeft, width: active.offsetWidth });
		}
		const observer = new ResizeObserver(measure);
		measure();
		list.querySelectorAll("[role=tab]").forEach(tab => observer.observe(tab));
		return () => observer.disconnect();
	}, [value]);

	const onKeyDown = (event: KeyboardEvent) => {
		const step = STEPS[event.key];
		if (!step) return;
		event.preventDefault();
		const next = (tabs.findIndex(tab => tab.value === value) + step + tabs.length) % tabs.length;
		onChange(tabs[next].value);
		ref.current?.querySelectorAll<HTMLElement>("[role=tab]")[next]?.focus();
	}

	return (
		<div
			ref={ref}
			role="tablist"
			aria-label={label}
			className={styles["tabs"]}
			onKeyDown={onKeyDown}
		>
			{indicator && (
				<span
					className={styles["tabs__indicator"]}
					style={indicator}
				/>
			)}
			{tabs.map(tab => (
				<button
					key={tab.value}
					type="button"
					role="tab"
					aria-selected={tab.value === value}
					tabIndex={tab.value === value ? 0 : -1}
					className={clsx(
						styles["tabs__tab"],
						{
							[styles["tabs__tab--active"]]: tab.value === value
						}
					)}
					onClick={() => onChange(tab.value)}
				>
					<WholePixelText>{tab.label}</WholePixelText>
					{!!tab.count && <span className={styles["tabs__count"]}>{tab.count}</span>}
				</button>
			))}
		</div>
	);
}

TabsWidget.displayName = "TabsWidget";