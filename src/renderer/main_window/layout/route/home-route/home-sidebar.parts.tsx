import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import { ComponentType, PropsWithChildren } from "react";
import { useTranslation } from "react-i18next";
import { NavLink } from "react-router";
import { fadeAnimated } from "@/renderer/main_window/animated/fade.animated";
import { useHoliday } from "@/renderer/main_window/context/holiday.context";
import styles from "@/renderer/main_window/layout/route/home-route/home-sidebar.module.scss";
import { holidaySnow } from "@/renderer/main_window/utils/holiday-look.util";
import { HolidayEffectWidget } from "@/renderer/main_window/widget/holiday-effect/holiday-effect.widget";
import { SnowfallWidget } from "@/renderer/main_window/widget/snowfall/snowfall.widget";
import { TooltipWidget } from "@/shared/widget";

const LARGEST_COUNT = 99;

const Count = ({ count }: { count: number }) => {
	const { t } = useTranslation();

	return (
		<AnimatePresence initial={false}>
			{count > 0 && (
				<motion.span
					variants={fadeAnimated}
					initial="initial"
					animate="animate"
					exit="exit"
					role="img"
					aria-label={t("home-sidebar.unread", { count })}
					className={styles["home-sidebar__count"]}
				>
					{count > LARGEST_COUNT ? `${LARGEST_COUNT}+` : count}
				</motion.span>
			)}
		</AnimatePresence>
	);
}

Count.displayName = "HomeSidebar.Count";

interface ItemProps {
	name: string;
	icon: ComponentType<{ size?: number }>;
	route: string | null;
	count?: number;
}

const Item = ({ name, icon: Icon, route, count = 0 }: ItemProps) => {
	const { t } = useTranslation();
	const content = (
		<>
			<Icon size={20} />
			{t(`home-sidebar.${name}`)}
		</>
	);

	if (route === null) {
		return (
			<TooltipWidget
				text={t("auth.soon")}
				isWide
			>
				<span
					aria-disabled
					className={clsx(
						styles["home-sidebar__item"],
						styles["home-sidebar__item--disabled"]
					)}
				>
					{content}
				</span>
			</TooltipWidget>
		);
	}

	return (
		<NavLink
			to={route}
			end
			className={({ isActive }) => clsx(
				styles["home-sidebar__item"],
				{
					[styles["home-sidebar__item--active"]]: isActive
				}
			)}
		>
			{content}
			<Count count={count} />
		</NavLink>
	);
}

Item.displayName = "HomeSidebar.Item";

type GroupProps = PropsWithChildren<{
	label: string;
}>

const Group = ({ label, children }: GroupProps) => (
	<div
		role="group"
		aria-label={label}
		className={styles["home-sidebar__group"]}
	>
		<span className={styles["home-sidebar__label"]}>{label}</span>
		{children}
	</div>
);

Group.displayName = "HomeSidebar.Group";

const Snow = () => {
	const { isPlain, effect } = holidaySnow(useHoliday(), "app-menu");

	return (isPlain || effect) && (
		<div
			className={styles["home-sidebar__snow"]}
			aria-hidden
		>
			{effect ? <HolidayEffectWidget effect={effect} /> : <SnowfallWidget />}
		</div>
	);
}

Snow.displayName = "HomeSidebar.Snow";

export const HomeSidebar = { Count, Item, Group, Snow }