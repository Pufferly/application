import clsx from "clsx";
import { useTranslation } from "react-i18next";
import { holidaysApi } from "@/api/holidays.api";
import { BoxIcon, PlusIcon } from "@/assets/icons/iconly/bold";
import { useHoliday } from "@/renderer/main_window/context/holiday.context";
import { useRemoteImage } from "@/renderer/main_window/hooks/remote-image.use";
import { holidayImage, holidaySea } from "@/renderer/main_window/utils/holiday-sea.util";
import { SnowCapWidget } from "@/renderer/main_window/widget/snow-cap/snow-cap.widget";
import { StartCard } from "@/renderer/main_window/widget/start-card/start-card.parts";
import styles from "@/renderer/main_window/widget/start-card/start-card.module.scss";
import { TooltipWidget, WholePixelText } from "@/shared/widget";

const ACTIONS = [
	{ name: "create", icon: PlusIcon },
	{ name: "catalog", icon: BoxIcon }
] as const;

export const StartCardWidget = () => {
	const { t } = useTranslation();
	const holiday = useHoliday();
	const { isWinter, hasFloes, hasSnow, capColor, colors } = holidaySea(holiday);
	const { image } = useRemoteImage(holidayImage(holiday, "boat"), holidaysApi.getImage);

	return (
		<div
			className={clsx(
				styles["start-card"],
				{
					[styles["start-card--winter"]]: isWinter,
					[styles["start-card--capped"]]: capColor
				}
			)}
			style={colors}
		>
			<div className={styles["start-card__surface"]}>
				{hasFloes ? <StartCard.Floes /> : <StartCard.Glints />}
				<StartCard.Boat
					picture={image}
					hasHat={isWinter}
				/>
				{hasSnow && <StartCard.Snow />}
			</div>
			{capColor && <SnowCapWidget color={capColor} />}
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