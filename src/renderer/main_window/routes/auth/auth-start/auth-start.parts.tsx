import clsx from "clsx";
import { ReactNode } from "react";
import styles from "@/renderer/main_window/routes/auth/auth-start/auth-start.module.scss";
import { TooltipWidget, WholePixelText } from "@/shared/widget";

interface OptionProps {
	icon: ReactNode;
	tile?: "dark" | "light";
	title: string;
	text: string;
	isPrimary?: boolean;
	isDisabled?: boolean;
	disabledReason?: string;
	onPress?: () => void;
}

const Option = ({ icon, tile, title, text, isPrimary = false, isDisabled = false, disabledReason, onPress }: OptionProps) => {
	const isOff = isDisabled || disabledReason !== undefined;
	const button = (
		<button
			type="button"
			aria-disabled={isOff}
			className={clsx(
				styles["option"],
				styles[isPrimary ? "option--primary" : "option--secondary"],
				{
					[styles["option--disabled"]]: isOff
				}
			)}
			onClick={isOff ? undefined : onPress}
		>
			<span
				className={clsx(
					styles["option__icon"],
					tile && styles[`option__icon--${tile}`]
				)}
			>
				{icon}
			</span>
			<span className={styles["option__texts"]}>
				<span className={styles["option__title"]}>
					<WholePixelText>{title}</WholePixelText>
				</span>
				<span className={styles["option__text"]}>{text}</span>
			</span>
		</button>
	);

	return disabledReason === undefined ? button : <TooltipWidget text={disabledReason}>{button}</TooltipWidget>;
}

Option.displayName = "AuthStart.Option";

export const AuthStart = { Option }