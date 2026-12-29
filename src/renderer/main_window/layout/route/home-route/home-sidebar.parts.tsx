import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import { ComponentType, PropsWithChildren } from "react";
import { useTranslation } from "react-i18next";
import { generatePath, NavLink } from "react-router";
import { fadeAnimated } from "@/renderer/main_window/animated/fade.animated";
import { SOON_CONFIGURE_SECTIONS } from "@/renderer/main_window/constants/instance.constant";
import { LOADER_NAMES } from "@/renderer/main_window/constants/loader.constant";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { useHoliday } from "@/renderer/main_window/context/holiday.context";
import { useInstanceCover } from "@/renderer/main_window/hooks/instance-cover.use";
import { Instance } from "@/renderer/main_window/interfaces/instance.interface";
import styles from "@/renderer/main_window/layout/route/home-route/home-sidebar.module.scss";
import { holidayEffect } from "@/renderer/main_window/utils/holiday-look.util";
import { HolidayEffectWidget } from "@/renderer/main_window/widget/holiday-effect/holiday-effect.widget";
import { InstanceIconWidget } from "@/renderer/main_window/widget/instance-icon/instance-icon.widget";
import { HolidayParticlesWidget } from "@/renderer/main_window/widget/holiday-particles/holiday-particles.widget";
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
	name?: string;
	text?: string;
	icon?: ComponentType<{ size?: number }>;
	route: string | null;
	count?: number;
}

const Item = ({ name, text, icon: Icon, route, count = 0 }: ItemProps) => {
	const { t } = useTranslation();
	const content = (
		<>
			{Icon && <Icon size={20} />}
			{text ?? t(`home-sidebar.${name}`)}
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

const Effect = () => {
	const { isPlain, effect } = holidayEffect(useHoliday(), "app-menu");

	return (isPlain || effect) && (
		<div
			className={styles["home-sidebar__effect"]}
			aria-hidden
		>
			{effect ? <HolidayEffectWidget effect={effect} /> : <HolidayParticlesWidget />}
		</div>
	);
}

Effect.displayName = "HomeSidebar.Effect";

const InstanceHeader = ({ instance }: { instance: Instance }) => {
	const { name, icon, loader, loaderVersion, minecraftVersion } = instance;
	const { cover } = useInstanceCover(instance);
	const loaderText = [LOADER_NAMES[loader], loaderVersion].filter(Boolean).join(" ");

	return (
		<div className={styles["home-sidebar__instance"]}>
			<div
				aria-hidden
				className={styles["home-sidebar__cover"]}
				style={{ background: cover ? `url("${cover}") center / cover` : `var(--base-color-loader-${loader}-bg)` }}
			/>
			<InstanceIconWidget
				item={icon}
				size={40}
			/>
			<div className={styles["home-sidebar__instance-texts"]}>
				<span className={styles["home-sidebar__instance-name"]}>{name}</span>
				<span className={styles["home-sidebar__instance-version"]}>{`${loaderText} · ${minecraftVersion}`}</span>
			</div>
		</div>
	);
}

InstanceHeader.displayName = "HomeSidebar.InstanceHeader";

const Configure = ({ instance }: { instance: Instance }) => {
	const { t } = useTranslation();

	return (
		<>
			<InstanceHeader instance={instance} />
			<nav
				aria-label={t("instance-configure.title")}
				className={styles["home-sidebar__nav"]}
			>
				<Group label={t("instance-configure.title")}>
					{SOON_CONFIGURE_SECTIONS.map(section => (
						<Item
							key={section}
							text={t(`instance-configure.sections.${section}`)}
							route={null}
						/>
					))}
					<Item
						text={t("instance-configure.sections.advanced")}
						route={generatePath(ROUTES.instanceConfigure, { id: instance.id })}
					/>
				</Group>
			</nav>
		</>
	);
}

Configure.displayName = "HomeSidebar.Configure";

export const HomeSidebar = { Count, Item, Group, Effect, InstanceHeader, Configure }