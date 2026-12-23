import clsx from "clsx";
import { PropsWithChildren, useState } from "react";
import styles from "@/shared/widget/base-widget/checkbox/checkbox.module.scss";

type CheckboxWidgetProps = PropsWithChildren<{
	isChecked: boolean;
	onChange: (isChecked: boolean) => void;
}>

export const CheckboxWidget = ({ isChecked, onChange, children }: CheckboxWidgetProps) => {
	const [isTouched, setIsTouched] = useState(false);

	return (
		<label className={styles["checkbox"]}>
			<button
				type="button"
				role="checkbox"
				aria-checked={isChecked}
				className={clsx(
					styles["checkbox__box"],
					{
						[styles["checkbox__box--checked"]]: isChecked,
						[styles["checkbox__box--touched"]]: isTouched
					}
				)}
				onKeyDown={event => {
					if (event.key !== "Enter") return;
					event.preventDefault();
					event.currentTarget.form?.requestSubmit();
				}}
				onClick={() => {
					setIsTouched(true);
					onChange(!isChecked);
				}}
			>
				<svg
					width={14}
					height={14}
					viewBox="0 0 24 24"
					fill="none"
					aria-hidden
					className={styles["checkbox__icon"]}
				>
					<path
						d="M4 12l5 5L20 6"
						pathLength={1}
						className={styles["checkbox__tick"]}
					/>
				</svg>
			</button>
			<span className={styles["checkbox__text"]}>{children}</span>
		</label>
	);
}

CheckboxWidget.displayName = "CheckboxWidget";