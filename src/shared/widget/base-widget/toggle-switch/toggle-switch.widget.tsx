import clsx from "clsx";
import styles from "@/shared/widget/base-widget/toggle-switch/toggle-switch.module.scss";
import { TooltipWidget } from "@/shared/widget/base-widget/tooltip/tooltip.widget";

interface ToggleSwitchWidgetProps {
	label: string;
	isChecked: boolean;
	disabledReason?: string;
	onChange: (isChecked: boolean) => void;
}

export const ToggleSwitchWidget = ({ label, isChecked, disabledReason, onChange }: ToggleSwitchWidgetProps) => {
	const isOff = disabledReason !== undefined;
	const toggle = (
		<button
			type="button"
			role="switch"
			aria-checked={isChecked}
			aria-label={label}
			aria-disabled={isOff}
			className={clsx(
				styles["toggle-switch"],
				{
					[styles["toggle-switch--checked"]]: isChecked,
					[styles["toggle-switch--disabled"]]: isOff
				}
			)}
			onClick={isOff ? undefined : () => onChange(!isChecked)}
		>
			<span className={styles["toggle-switch__thumb"]} />
		</button>
	);

	return isOff ? <TooltipWidget text={disabledReason}>{toggle}</TooltipWidget> : toggle;
}

ToggleSwitchWidget.displayName = "ToggleSwitchWidget";