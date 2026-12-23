import clsx from "clsx";
import { ComponentType } from "react";
import { TooltipWidget } from "@/shared/widget/base-widget/tooltip/tooltip.widget";
import { WholePixelText } from "@/shared/widget/primitive/whole-pixel-text.widget";
import styles from "@/shared/widget/base-widget/button/button-link.module.scss";

interface ButtonWidgetProps {
	text: string;
	variant: "primary" | "secondary" | "danger";
	type?: "button" | "submit";
	size?: "small" | "medium" | "large";
	icon?: ComponentType<{ size?: number }>;
	isWide?: boolean;
	isDisabled?: boolean;
	disabledReason?: string;
	onPress?: () => void;
}

export const ButtonWidget = ({
	text, variant, type = "button", size = "small", icon: Icon, isWide = false, isDisabled = false, disabledReason, onPress
}: ButtonWidgetProps) => {
	const isOff = isDisabled || disabledReason !== undefined;
	const button = (
		<button
			type={isOff ? "button" : type}
			className={clsx(
				styles["button-link"],
				styles[`button-link--${isOff ? "disabled" : variant}`],
				styles[`button-link--${size}`],
				{
					[styles["button-link--wide"]]: isWide
				}
			)}
			aria-disabled={isOff}
			onClick={isOff ? undefined : onPress}
		>
			{Icon && <Icon size={size === "small" ? 18 : 20} />}
			<WholePixelText>{text}</WholePixelText>
		</button>
	);

	return disabledReason === undefined ? button : <TooltipWidget text={disabledReason}>{button}</TooltipWidget>;
}