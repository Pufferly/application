import clsx from "clsx";
import { useState } from "react";
import { cellsOf, digitsOf, keepCaretAtEnd } from "@/shared/utils/verification-code.util";
import styles from "@/shared/widget/base-widget/verification-code/verification-code.module.scss";

interface VerificationCodeWidgetProps {
	label: string;
	value: string;
	isWrong: boolean;
	isDisabled: boolean;
	onChange: (value: string) => void;
}

export const VerificationCodeWidget = ({ label, value, isWrong, isDisabled, onChange }: VerificationCodeWidgetProps) => {
	const [isFocused, setIsFocused] = useState(false);

	return (
		<div className={styles["verification-code"]}>
			<input
				className={styles["verification-code__input"]}
				name="code"
				value={value}
				inputMode="numeric"
				autoComplete="off"
				autoFocus
				readOnly={isDisabled}
				aria-label={label}
				aria-invalid={isWrong}
				onChange={event => onChange(digitsOf(event.target.value))}
				onSelect={event => keepCaretAtEnd(event.currentTarget)}
				onFocus={() => setIsFocused(true)}
				onBlur={() => setIsFocused(false)}
			/>
			{cellsOf(value).map(({ digit, isCurrent }, index) => (
				<span
					key={index}
					className={clsx(
						styles["verification-code__cell"],
						{
							[styles["verification-code__cell--current"]]: isCurrent && isFocused && !isDisabled,
							[styles["verification-code__cell--empty"]]: !digit,
							[styles["verification-code__cell--error"]]: isWrong,
							[styles["verification-code__cell--disabled"]]: isDisabled
						}
					)}
					aria-hidden
				>
					{digit}
				</span>
			))}
		</div>
	);
}

VerificationCodeWidget.displayName = "VerificationCodeWidget";