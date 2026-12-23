import clsx from "clsx";
import { ReactNode, Ref, useId } from "react";
import { FieldErrorWidget } from "@/shared/widget/base-widget/field-error/field-error.widget";
import styles from "@/shared/widget/base-widget/input-floating/input-floating.module.scss";

export interface InputFloatingWidgetProps {
	ref?: Ref<HTMLInputElement>;
	label: string;
	hint?: string;
	value: string;
	error?: string | null;
	type?: "text" | "password";
	name: string;
	action?: ReactNode;
	maxLength?: number;
	isAutoFocused?: boolean;
	onChange: (value: string) => void;
}

export const InputFloatingWidget = ({
	ref, label, hint = " ", value, error = null, type = "text", name, action, maxLength, isAutoFocused = false, onChange
}: InputFloatingWidgetProps) => {
	const id = useId();

	return (
		<div>
			<div
				className={clsx(
					styles["input-floating__field"],
					{
						[styles["input-floating__field--error"]]: error
					}
				)}
			>
				<input
					ref={ref}
					id={id}
					type={type}
					name={name}
					value={value}
					maxLength={maxLength}
					placeholder={hint}
					autoComplete="off"
					autoFocus={isAutoFocused}
					spellCheck={false}
					aria-invalid={error !== null}
					aria-describedby={`${id}-error`}
					className={clsx(
						styles["input-floating__input"],
						{
							[styles["input-floating__input--with-action"]]: action
						}
					)}
					onChange={event => onChange(event.target.value)}
				/>
				<label
					htmlFor={id}
					className={styles["input-floating__label"]}
				>
					{label}
				</label>
				{action && <div className={styles["input-floating__action"]}>{action}</div>}
			</div>
			<FieldErrorWidget
				id={`${id}-error`}
				text={error}
			/>
		</div>
	);
}

InputFloatingWidget.displayName = "InputFloatingWidget";