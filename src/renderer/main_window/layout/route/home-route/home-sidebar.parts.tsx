import clsx from "clsx";
import { ComponentType, PropsWithChildren } from "react";
import { useTranslation } from "react-i18next";
import { NavLink } from "react-router";
import styles from "@/renderer/main_window/layout/route/home-route/home-sidebar.module.scss";
import { TooltipWidget } from "@/shared/widget";

interface ItemProps {
	name: string;
	icon: ComponentType<{ size?: number }>;
	route: string | null;
}

const Item = ({ name, icon: Icon, route }: ItemProps) => {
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

export const HomeSidebar = { Item, Group }