import clsx from "clsx";
import { useTranslation } from "react-i18next";
import { BoxIcon, PlusIcon } from "@/assets/icons/iconly/bold";
import { StartCard } from "@/renderer/main_window/widget/start-card/start-card.parts";
import styles from "@/renderer/main_window/widget/start-card/start-card.module.scss";
import { TooltipWidget, WholePixelText } from "@/shared/widget";

const ACTIONS = [
	{ name: "create", icon: PlusIcon },
	{ name: "catalog", icon: BoxIcon }
] as const;

export const StartCardWidget = () => {
	const { t } = useTranslation();

	return (
		<div className={styles["start-card"]}>
			<StartCard.Glints />
			<StartCard.Boat />
			<div className={styles["start-card__content"]}>
				<p className={styles["start-card__caption"]}>{t("home.start.caption")}</p>
				<h2 className={styles["start-card__title"]}>{t("home.start.title")}</h2>
				<p className={styles["start-card__text"]}>{t("home.start.text")}</p>
				<div className={styles["start-card__actions"]}>
					{ACTIONS.map(({ name, icon: Icon }) => (
						<TooltipWidget
							key={name}
							text={t("auth.soon")}
						>
							<button
								type="button"
								aria-disabled
								className={clsx(
									styles["start-card__button"],
									styles[`start-card__button--${name}`]
								)}
							>
								<Icon size={20} />
								<WholePixelText>{t(`home.start.${name}`)}</WholePixelText>
							</button>
						</TooltipWidget>
					))}
				</div>
			</div>
		</div>
	);
}

StartCardWidget.displayName = "StartCardWidget";