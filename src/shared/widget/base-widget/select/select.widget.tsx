import clsx from "clsx";
import { useId, useState } from "react";
import { ArrowDown2Icon } from "@/assets/icons/iconly/bold";
import { useSelect } from "@/shared/hooks/base-widget/select.use";
import { opensUp } from "@/shared/utils/menu-side.util";
import styles from "@/shared/widget/base-widget/select/select.module.scss";
import { TooltipWidget } from "@/shared/widget/base-widget/tooltip/tooltip.widget";

const TALLEST_MENU = 260;

interface SelectWidgetProps {
	label: string;
	size?: "small" | "medium";
	options: readonly string[];
	value: string | null;
	disabledReason?: string;
	isLoading?: boolean;
	textOf?: (option: string) => string;
	onChange: (value: string) => void;
}

export const SelectWidget = ({
	label, size = "medium", options, value, disabledReason, isLoading = false, textOf = option => option, onChange
}: SelectWidgetProps) => {
	const { ref, isOpen, activeIndex, setActiveIndex, toggle, select, onKeyDown } = useSelect(options, value, onChange);
	const [isUp, setIsUp] = useState(false);
	const listId = useId();
	const isOff = disabledReason !== undefined || isLoading;
	const text = value === null ? "—" : textOf(value);

	const press = () => {
		setIsUp(opensUp(ref.current, TALLEST_MENU));
		toggle();
	}

	const control = (
		<button
			type="button"
			role="combobox"
			aria-haspopup="listbox"
			aria-expanded={isOpen}
			aria-controls={listId}
			aria-activedescendant={isOpen && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
			aria-disabled={isOff}
			aria-busy={isLoading}
			aria-label={`${label}: ${text}`}
			className={clsx(
				styles["select__control"],
				styles[`select__control--${size}`],
				{
					[styles["select__control--open"]]: isOpen,
					[styles["select__control--disabled"]]: disabledReason !== undefined
				}
			)}
			onClick={isOff ? undefined : press}
		>
			{isLoading ? <span className={styles["select__skeleton"]} /> : <span className={styles["select__text"]}>{text}</span>}
			<ArrowDown2Icon
				size={18}
				className={clsx(
					styles["select__arrow"],
					{
						[styles["select__arrow--open"]]: isOpen
					}
				)}
			/>
		</button>
	);

	return (
		<div
			ref={ref}
			className={styles["select"]}
			onKeyDown={isOff ? undefined : onKeyDown}
		>
			{disabledReason === undefined ? control : (
				<TooltipWidget
					text={disabledReason}
					isWide
				>
					{control}
				</TooltipWidget>
			)}
			<ul
				id={listId}
				role="listbox"
				tabIndex={-1}
				aria-label={label}
				className={clsx(
					styles["select__menu"],
					{
						[styles["select__menu--up"]]: isUp,
						[styles["select__menu--open"]]: isOpen
					}
				)}
				onMouseDown={event => {
					if (event.target !== event.currentTarget) event.preventDefault();
				}}
				onMouseLeave={() => setActiveIndex(-1)}
			>
				{options.map((option, index) => (
					<li
						key={option}
						id={`${listId}-${index}`}
						role="option"
						aria-selected={option === value}
						className={clsx(
							styles["select__option"],
							{
								[styles["select__option--active"]]: index === activeIndex,
								[styles["select__option--selected"]]: option === value
							}
						)}
						onMouseEnter={() => setActiveIndex(index)}
						onClick={() => select(option)}
					>
						{textOf(option)}
					</li>
				))}
			</ul>
		</div>
	);
}

SelectWidget.displayName = "SelectWidget";