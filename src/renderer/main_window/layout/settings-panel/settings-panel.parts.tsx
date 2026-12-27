import clsx from "clsx";
import { PropsWithChildren, useId } from "react";
import { Settings } from "@/renderer/main_window/interfaces/settings.interface";
import styles from "@/renderer/main_window/layout/settings-panel/settings-panel.module.scss";

export interface SettingsSectionProps {
	settings: Settings;
	onChange: (part: Partial<Settings>) => void;
}

type SectionProps = PropsWithChildren<{
	title: string;
	text: string;
	hint?: string;
	isInline?: boolean;
}>

const Section = ({ title, text, hint, isInline = false, children }: SectionProps) => {
	const titleId = useId();

	return (
		<section
			aria-labelledby={titleId}
			className={clsx(
				styles["settings-panel__section"],
				{
					[styles["settings-panel__section--inline"]]: isInline
				}
			)}
		>
			<div className={styles["settings-panel__texts"]}>
				<h3
					id={titleId}
					className={styles["settings-panel__title"]}
				>
					{title}
				</h3>
				<p className={styles["settings-panel__text"]}>{text}</p>
				{hint && <p className={styles["settings-panel__hint"]}>{hint}</p>}
			</div>
			{children}
		</section>
	);
}

Section.displayName = "SettingsPanel.Section";

export const SettingsPanel = { Section }