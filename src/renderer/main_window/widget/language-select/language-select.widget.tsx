import clsx from "clsx";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { FlagEnIcon, FlagRuIcon, FlagUkIcon } from "@/assets/icons/flags";
import { ArrowDown2Icon } from "@/assets/icons/iconly/bold";
import { useLanguageSelect } from "@/renderer/main_window/hooks/language-select.use";
import styles from "@/renderer/main_window/widget/language-select/language-select.module.scss";
import { LANGUAGE_NAMES, LOCALES } from "@/shared/constants/localization.constant";
import { WholePixelText } from "@/shared/widget";

const FLAGS = { en: FlagEnIcon, ru: FlagRuIcon, uk: FlagUkIcon }

interface LanguageSelectWidgetProps {
	variant?: "compact" | "named";
}

export const LanguageSelectWidget = ({ variant = "compact" }: LanguageSelectWidgetProps) => {
	const { t } = useTranslation();
	const { ref, isOpen, activeIndex, locale, setActiveIndex, toggle, select, onKeyDown } = useLanguageSelect();
	const listId = useId();
	const SelectedFlag = FLAGS[locale];

	return (
		<div
			ref={ref}
			className={styles["language-select"]}
		>
			<button
				type="button"
				aria-haspopup="listbox"
				aria-expanded={isOpen}
				aria-controls={listId}
				aria-activedescendant={isOpen && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
				aria-label={`${t("language.label")}: ${LANGUAGE_NAMES[locale]}`}
				className={clsx(
					styles["language-select__control"],
					{
						[styles["language-select__control--open"]]: isOpen
					}
				)}
				onClick={toggle}
				onKeyDown={onKeyDown}
			>
				<SelectedFlag
					size={20}
					className={styles["language-select__flag"]}
				/>
				{variant === "named" && (
					<span className={styles["language-select__name"]}>
						<WholePixelText>{LANGUAGE_NAMES[locale]}</WholePixelText>
					</span>
				)}
				<ArrowDown2Icon
					size={16}
					className={clsx(
						styles["language-select__arrow"],
						{
							[styles["language-select__arrow--open"]]: isOpen
						}
					)}
				/>
			</button>
			<ul
				id={listId}
				role="listbox"
				aria-label={t("language.label")}
				className={clsx(
					styles["language-select__menu"],
					styles[`language-select__menu--${variant}`],
					{
						[styles["language-select__menu--open"]]: isOpen
					}
				)}
				onMouseDown={event => event.preventDefault()}
				onMouseLeave={() => setActiveIndex(-1)}
			>
				{LOCALES.map((option, index) => {
					const Flag = FLAGS[option];

					return (
						<li
							key={option}
							id={`${listId}-${index}`}
							role="option"
							lang={option}
							aria-selected={option === locale}
							className={clsx(
								styles["language-select__option"],
								{
									[styles["language-select__option--active"]]: index === activeIndex,
									[styles["language-select__option--selected"]]: option === locale
								}
							)}
							onMouseEnter={() => setActiveIndex(index)}
							onClick={() => select(option)}
						>
							<Flag
								size={20}
								className={styles["language-select__flag"]}
							/>
							{LANGUAGE_NAMES[option]}
						</li>
					);
				})}
			</ul>
		</div>
	);
}

LanguageSelectWidget.displayName = "LanguageSelectWidget";