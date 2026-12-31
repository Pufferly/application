import clsx from "clsx";
import { ComponentType } from "react";
import { TooltipWidget } from "@/shared/widget/base-widget/tooltip/tooltip.widget";
import styles from "@/shared/widget/window-control/window-control.module.scss";

interface WindowControlWidgetProps {
	icon: ComponentType<{ size?: number }>;
	size: number;
	label: string;
	isClose?: boolean;
	disabledReason?: string;
	onPress: () => Promise<void>;
}

export const WindowControlWidget = ({ icon: Icon, size, label, isClose = false, disabledReason, onPress }: WindowControlWidgetProps) => {
	const isOff = disabledReason !== undefined;
	const control = (
		<button
			type="button"
			tabIndex={-1}
			aria-label={label}
			aria-disabled={isOff}
			className={clsx(
				styles["window-control"],
				{
					[styles["window-control--close"]]: isClose,
					[styles["window-control--disabled"]]: isOff
				}
			)}
			onClick={isOff ? undefined : () => void onPress()}
		>
			<Icon size={size} />
		</button>
	);

	return isOff ? <TooltipWidget text={disabledReason}>{control}</TooltipWidget> : control;
}

WindowControlWidget.displayName = "WindowControlWidget";