import clsx from "clsx";
import { ComponentType } from "react";
import { useTranslation } from "react-i18next";
import { BoxIcon, PlusIcon } from "@/assets/icons/iconly/bold";
import { ArrowRightCircleIcon } from "@/assets/icons/iconly/bulk";
import styles from "@/renderer/main_window/routes/home/home.module.scss";
import { TooltipWidget } from "@/shared/widget";

interface ChoiceProps {
	name: "create" | "catalog";
	icon: ComponentType<{ size?: number }>;
	isMain?: boolean;
	onPress?: () => void;
}

const Choice = ({ name, icon: Icon, isMain = false, onPress }: ChoiceProps) => {
	const { t } = useTranslation();
	const choice = (
		<button
			type="button"
			aria-disabled={!onPress}
			className={styles["home__choice"]}
			onClick={onPress}
		>
			<span
				className={clsx(
					styles["home__choice-icon"],
					{
						[styles["home__choice-icon--main"]]: isMain
					}
				)}
			>
				<Icon size={24} />
			</span>
			<strong className={styles["home__choice-title"]}>{t(`home.start.${name}.title`)}</strong>
			<span className={styles["home__choice-text"]}>{t(`home.start.${name}.text`)}</span>
			<ArrowRightCircleIcon
				size={24}
				className={styles["home__choice-arrow"]}
			/>
		</button>
	);

	if (onPress) return choice;

	return (
		<TooltipWidget
			text={t("auth.soon")}
			isWide
		>
			{choice}
		</TooltipWidget>
	);
}

Choice.displayName = "Home.Choice";

const Start = () => {
	const { t } = useTranslation();

	return (
		<div className={styles["home__start"]}>
			<h2 className={styles["home__heading"]}>{t("home.start.title")}</h2>
			<div className={styles["home__choices"]}>
				<Choice
					name="create"
					icon={PlusIcon}
					isMain
				/>
				<Choice
					name="catalog"
					icon={BoxIcon}
				/>
			</div>
		</div>
	);
}

Start.displayName = "Home.Start";

export const Home = { Choice, Start }