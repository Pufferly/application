import clsx from "clsx";
import { useRef } from "react";
import { CloseIcon, SearchIcon } from "@/assets/icons/custom";
import styles from "@/shared/widget/base-widget/input-search/input-search.module.scss";

interface InputSearchWidgetProps {
	value: string;
	label: string;
	clearLabel: string;
	isAutoFocused?: boolean;
	onChange: (value: string) => void;
}

export const InputSearchWidget = ({ value, label, clearLabel, isAutoFocused = false, onChange }: InputSearchWidgetProps) => {
	const ref = useRef<HTMLInputElement>(null);

	const clear = () => {
		onChange("");
		ref.current?.focus();
	}

	return (
		<label className={styles["input-search"]}>
			<SearchIcon
				size={18}
				className={styles["input-search__icon"]}
			/>
			<input
				ref={ref}
				type="text"
				role="searchbox"
				value={value}
				placeholder={label}
				aria-label={label}
				autoComplete="off"
				autoFocus={isAutoFocused}
				spellCheck={false}
				className={styles["input-search__input"]}
				onChange={event => onChange(event.target.value)}
				onKeyDown={event => {
					if (event.key !== "Escape" || !value) return;
					event.preventDefault();
					onChange("");
				}}
			/>
			<button
				type="button"
				tabIndex={value ? undefined : -1}
				aria-label={clearLabel}
				aria-hidden={!value}
				className={clsx(
					styles["input-search__clear"],
					{
						[styles["input-search__clear--visible"]]: value
					}
				)}
				onClick={clear}
			>
				<CloseIcon size={16} />
			</button>
		</label>
	);
}

InputSearchWidget.displayName = "InputSearchWidget";