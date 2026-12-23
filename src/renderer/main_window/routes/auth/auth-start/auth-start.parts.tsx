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
	disabledReason?: string;
}

const Option = ({ icon, tile, title, text, isPrimary = false, disabledReason }: OptionProps) => {
	const isDisabled = disabledReason !== undefined;
	const button = (
		<button
			type="button"
			aria-disabled={isDisabled}
			className={clsx(
				styles["option"],
				styles[isPrimary ? "option--primary" : "option--secondary"],
				{
					[styles["option--disabled"]]: isDisabled
				}
			)}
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

	return isDisabled ? <TooltipWidget text={disabledReason}>{button}</TooltipWidget> : button;
}

Option.displayName = "AuthStart.Option";

export const AuthStart = { Option }