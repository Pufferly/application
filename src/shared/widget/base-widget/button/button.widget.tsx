import clsx from "clsx";
import { ComponentType } from "react";
import { TooltipWidget } from "@/shared/widget/base-widget/tooltip/tooltip.widget";
import { LoaderSpinnerWidget } from "@/shared/widget/primitive/loader-spinner.widget";
import { WholePixelText } from "@/shared/widget/primitive/whole-pixel-text.widget";
import styles from "@/shared/widget/base-widget/button/button-link.module.scss";

interface ButtonWidgetProps {
	text: string;
	variant: "primary" | "secondary" | "danger";
	type?: "button" | "submit";
	form?: string;
	size?: "small" | "medium";
	icon?: ComponentType<{ size?: number }>;
	endIcon?: ComponentType<{ size?: number }>;
	isWide?: boolean;
	isDisabled?: boolean;
	disabledReason?: string;
	isLoading?: boolean;
	onPress?: () => void;
}

export const ButtonWidget = ({
	text, variant, type = "button", form, size = "small", icon: Icon, endIcon: EndIcon, isWide = false, isDisabled = false,
	disabledReason, isLoading = false, onPress
}: ButtonWidgetProps) => {
	const isOff = isDisabled || disabledReason !== undefined;
	const iconSize = size === "small" ? 18 : 20;
	const button = (
		<button
			type={isOff ? "button" : type}
			form={form}
			className={clsx(
				styles["button-link"],
				styles[`button-link--${isOff ? "disabled" : variant}`],
				styles[`button-link--${size}`],
				{
					[styles["button-link--wide"]]: isWide,
					[styles["button-link--loading"]]: isLoading
				}
			)}
			aria-disabled={isOff || isLoading}
			aria-busy={isLoading}
			onClick={isOff || isLoading ? undefined : onPress}
		>
			<span className={styles["button-link__content"]}>
				{Icon && <Icon size={iconSize} />}
				<WholePixelText>{text}</WholePixelText>
				{EndIcon && <EndIcon size={iconSize} />}
			</span>
			<span className={styles["button-link__loader"]}>
				<LoaderSpinnerWidget
					size={size === "small" ? 16 : 20}
					width={2}
				/>
			</span>
		</button>
	);

	return disabledReason === undefined ? button : <TooltipWidget text={disabledReason}>{button}</TooltipWidget>;
}