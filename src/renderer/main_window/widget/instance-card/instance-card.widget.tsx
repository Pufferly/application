import clsx from "clsx";
import { ReactNode } from "react";
import { Link } from "react-router";
import { LOADER_NAMES } from "@/renderer/main_window/constants/loader.constant";
import { Loader } from "@/renderer/main_window/interfaces/instance.interface";
import styles from "@/renderer/main_window/widget/instance-card/instance-card.module.scss";
import { InstanceIconWidget } from "@/renderer/main_window/widget/instance-icon/instance-icon.widget";

interface InstanceCardWidgetProps {
	name: string;
	icon: string;
	loader: Loader;
	minecraftVersion: string | null;
	cover: string | null;
	isReady?: boolean;
	route?: string;
	status?: ReactNode;
}

export const InstanceCardWidget = ({ name, icon, loader, minecraftVersion, cover, isReady = true, route, status }: InstanceCardWidgetProps) => (
	<div
		className={clsx(
			styles["instance-card"],
			styles[`instance-card--${loader}`]
		)}
	>
		<span
			aria-hidden
			className={styles["instance-card__cover"]}
		>
			{cover ? (
				<img
					src={cover}
					alt=""
					draggable={false}
					className={styles["instance-card__picture"]}
				/>
			) : isReady && [...name.trim()][0]?.toUpperCase()}
		</span>
		<div className={styles["instance-card__content"]}>
			<div className={styles["instance-card__name-row"]}>
				<InstanceIconWidget
					item={icon}
					size={32}
				/>
				<h2 className={styles["instance-card__name"]}>
					{route ? (
						<Link
							to={route}
							draggable={false}
							className={styles["instance-card__link"]}
						>
							{name}
						</Link>
					) : name}
				</h2>
			</div>
			{status ?? (
				<p className={styles["instance-card__details"]}>
					<span className={styles["instance-card__loader"]}>{LOADER_NAMES[loader]}</span>
					{minecraftVersion}
				</p>
			)}
		</div>
	</div>
);

InstanceCardWidget.displayName = "InstanceCardWidget";