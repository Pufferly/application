import clsx from "clsx";
import { ComponentType } from "react";
import styles from "@/shared/widget/base-widget/icon-button/icon-button.module.scss";
import { TooltipWidget } from "@/shared/widget/base-widget/tooltip/tooltip.widget";
import { LoaderSpinnerWidget } from "@/shared/widget/primitive/loader-spinner.widget";

interface IconButtonWidgetProps {
	icon: ComponentType<{ size?: number }>;
	label: string;
	variant?: "plain" | "tertiary";
	type?: "button" | "submit";
	size?: number;
	isDisabled?: boolean;
	disabledReason?: string;
	isLoading?: boolean;
	onPress?: () => void;
}

export const IconButtonWidget = ({
	icon: Icon, label, variant = "tertiary", type = "button", size = 18, isDisabled = false, disabledReason, isLoading = false, onPress
}: IconButtonWidgetProps) => {
	const isOff = isDisabled || disabledReason !== undefined;

	return (
		<TooltipWidget text={disabledReason ?? label}>
			<button
				type={isOff || isLoading ? "button" : type}
				aria-label={label}
				aria-disabled={isOff || isLoading}
				aria-busy={isLoading}
				className={clsx(
					styles["icon-button"],
					styles[`icon-button--${variant}`],
					{
						[styles["icon-button--disabled"]]: isOff,
						[styles["icon-button--loading"]]: isLoading
					}
				)}
				onClick={isOff || isLoading ? undefined : onPress}
			>
				{isLoading ? (
					<LoaderSpinnerWidget
						size={size - 2}
						width={2}
					/>
				) : <Icon size={size} />}
			</button>
		</TooltipWidget>
	);
}

IconButtonWidget.displayName = "IconButtonWidget";