import clsx from "clsx";
import styles from "@/shared/widget/base-widget/toggle-switch/toggle-switch.module.scss";

interface ToggleSwitchWidgetProps {
	label: string;
	isChecked: boolean;
	onChange: (isChecked: boolean) => void;
}

export const ToggleSwitchWidget = ({ label, isChecked, onChange }: ToggleSwitchWidgetProps) => (
	<button
		type="button"
		role="switch"
		aria-checked={isChecked}
		aria-label={label}
		className={clsx(
			styles["toggle-switch"],
			{
				[styles["toggle-switch--checked"]]: isChecked
			}
		)}
		onClick={() => onChange(!isChecked)}
	>
		<span className={styles["toggle-switch__thumb"]} />
	</button>
);

ToggleSwitchWidget.displayName = "ToggleSwitchWidget";