import clsx from "clsx";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { BoxIcon, PlusIcon } from "@/assets/icons/iconly/bold";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { useHoliday } from "@/renderer/main_window/context/holiday.context";
import { useHolidayPicture } from "@/renderer/main_window/hooks/holiday-picture.use";
import { InstancesRouteState } from "@/renderer/main_window/interfaces/instance.interface";
import { holidayLook } from "@/renderer/main_window/utils/holiday-look.util";
import { SnowEdgeWidget } from "@/renderer/main_window/widget/snow-edge/snow-edge.widget";
import { StartCard } from "@/renderer/main_window/widget/start-card/start-card.parts";
import styles from "@/renderer/main_window/widget/start-card/start-card.module.scss";
import { TooltipWidget, WholePixelText } from "@/shared/widget";

export const StartCardWidget = () => {
	const { t } = useTranslation();
	const holiday = useHoliday();
	const { isWinter, hasFloes, edgeColor, colors } = holidayLook(holiday);
	const picture = useHolidayPicture("boat");
	const navigate = useNavigate();

	const create = () => {
		const state: InstancesRouteState = { isCreating: true }
		void navigate(ROUTES.instances, { state });
	}

	return (
		<div
			className={clsx(
				styles["start-card"],
				{
					[styles["start-card--winter"]]: isWinter,
					[styles["start-card--edged"]]: edgeColor
				}
			)}
			style={colors}
		>
			<div className={styles["start-card__surface"]}>
				{hasFloes ? <StartCard.Floes /> : <StartCard.Glints />}
				<StartCard.Boat picture={picture} />
				<StartCard.Snow />
			</div>
			{edgeColor && <SnowEdgeWidget color={edgeColor} />}
			<div className={styles["start-card__content"]}>
				<p className={styles["start-card__caption"]}>{t("home.start.caption")}</p>
				<h2 className={styles["start-card__title"]}>{t("home.start.title")}</h2>
				<p className={styles["start-card__text"]}>{t("home.start.text")}</p>
				<div className={styles["start-card__actions"]}>
					<button
						type="button"
						className={clsx(
							styles["start-card__button"],
							styles["start-card__button--create"]
						)}
						onClick={create}
					>
						<PlusIcon size={20} />
						<WholePixelText>{t("home.start.create")}</WholePixelText>
					</button>
					<TooltipWidget text={t("auth.soon")}>
						<button
							type="button"
							aria-disabled
							className={clsx(
								styles["start-card__button"],
								styles["start-card__button--catalog"]
							)}
						>
							<BoxIcon size={20} />
							<WholePixelText>{t("home.start.catalog")}</WholePixelText>
						</button>
					</TooltipWidget>
				</div>
			</div>
		</div>
	);
}

StartCardWidget.displayName = "StartCardWidget";