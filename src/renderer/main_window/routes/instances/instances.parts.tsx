import clsx from "clsx";
import { useTranslation } from "react-i18next";
import { generatePath, useNavigate } from "react-router";
import { BoxIcon, CategoryIcon, PlusIcon, SearchIcon } from "@/assets/icons/iconly/bold";
import { DEFAULT_INSTANCE_ICON } from "@/renderer/main_window/constants/instance.constant";
import { LOADER_CHIPS } from "@/renderer/main_window/constants/loader.constant";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { useGameActivity } from "@/renderer/main_window/context/game.context";
import { useInstanceCover } from "@/renderer/main_window/hooks/instance-cover.use";
import { PackInstall } from "@/renderer/main_window/interfaces/catalog.interface";
import { Instance, LoaderFilter } from "@/renderer/main_window/interfaces/instance.interface";
import styles from "@/renderer/main_window/routes/instances/instances.module.scss";
import { EmptyStateWidget } from "@/renderer/main_window/widget/empty-state/empty-state.widget";
import { FilterChipsWidget } from "@/renderer/main_window/widget/filter-chips/filter-chips.widget";
import { InstanceCardWidget } from "@/renderer/main_window/widget/instance-card/instance-card.widget";
import { ButtonWidget, InputSearchWidget, LinearProgressWidget } from "@/shared/widget";

const CARD_DELAY = 0.03;
const LAST_DELAYED_CARD = 10;

interface ToolsProps {
	query: string;
	onSearch: (query: string) => void;
	onCreate: () => void;
}

const Tools = ({ query, onSearch, onCreate }: ToolsProps) => {
	const { t } = useTranslation();

	return (
		<div className={styles["instances__tools"]}>
			<div className={styles["instances__search"]}>
				<InputSearchWidget
					value={query}
					label={t("instances.search")}
					clearLabel={t("instances.clear")}
					onChange={onSearch}
				/>
			</div>
			<ButtonWidget
				text={t("instances.create")}
				variant="primary"
				icon={PlusIcon}
				onPress={onCreate}
			/>
		</div>
	);
}

Tools.displayName = "Instances.Tools";

const Filters = ({ loader, onSelect }: { loader: LoaderFilter; onSelect: (loader: LoaderFilter) => void }) => {
	const { t } = useTranslation();

	return (
		<FilterChipsWidget<LoaderFilter>
			label={t("instances.loader")}
			chips={[{ name: "all", text: t("instances.all") }, ...LOADER_CHIPS]}
			selected={loader}
			onSelect={onSelect}
		/>
	);
}

Filters.displayName = "Instances.Filters";

const Card = ({ instance, index }: { instance: Instance; index: number }) => {
	const { id, name, icon, loader, minecraftVersion } = instance;
	const { cover, isReady } = useInstanceCover(instance);

	return (
		<li
			className={styles["instances__item"]}
			style={{ animationDelay: `${Math.min(index, LAST_DELAYED_CARD) * CARD_DELAY}s` }}
		>
			<InstanceCardWidget
				name={name}
				icon={icon}
				loader={loader}
				minecraftVersion={minecraftVersion}
				cover={cover}
				isReady={isReady}
				route={generatePath(ROUTES.instance, { id })}
			/>
		</li>
	);
}

Card.displayName = "Instances.Card";

const Installing = ({ install: { id, slug, name, loader, minecraftVersion } }: { install: PackInstall }) => {
	const { t } = useTranslation();
	const activity = useGameActivity(id);
	const isFailed = activity?.kind === "failed";
	const isDownloading = activity?.kind === "downloading" && activity.total > 0;
	const percent = isDownloading ? Math.floor(activity.done / activity.total * 100) : null;
	const label = percent === null ? t("pack.card.waiting") : t("pack.card.progress", { percent });

	return (
		<li className={styles["instances__item"]}>
			<InstanceCardWidget
				name={name}
				icon={DEFAULT_INSTANCE_ICON}
				loader={loader}
				minecraftVersion={minecraftVersion}
				cover={null}
				route={generatePath(ROUTES.catalogPack, { slug })}
				status={
					<div className={styles["instances__status"]}>
						<span
							className={clsx(
								styles["instances__status-text"],
								{
									[styles["instances__status-text--failed"]]: isFailed
								}
							)}
						>
							{isFailed ? t("pack.card.failed") : label}
						</span>
						{!isFailed && (
							<LinearProgressWidget
								value={percent}
								max={100}
								label={label}
							/>
						)}
					</div>
				}
			/>
		</li>
	);
}

Installing.displayName = "Instances.Installing";

const Empty = ({ onCreate }: { onCreate: () => void }) => {
	const { t } = useTranslation();
	const navigate = useNavigate();

	return (
		<EmptyStateWidget
			icon={CategoryIcon}
			title={t("instances.empty.title")}
			text={t("instances.empty.text")}
		>
			<div className={styles["instances__actions"]}>
				<ButtonWidget
					text={t("instances.create")}
					variant="primary"
					icon={PlusIcon}
					onPress={onCreate}
				/>
				<ButtonWidget
					text={t("instances.catalog")}
					variant="secondary"
					icon={BoxIcon}
					onPress={() => void navigate(ROUTES.catalog)}
				/>
			</div>
		</EmptyStateWidget>
	);
}

Empty.displayName = "Instances.Empty";

const NothingFound = ({ text, onReset }: { text: string; onReset: () => void }) => {
	const { t } = useTranslation();

	return (
		<EmptyStateWidget
			icon={SearchIcon}
			title={t("instances.nothing.title")}
			text={text}
		>
			<ButtonWidget
				text={t("instances.nothing.show-all")}
				variant="secondary"
				onPress={onReset}
			/>
		</EmptyStateWidget>
	);
}

NothingFound.displayName = "Instances.NothingFound";

export const Instances = { Tools, Filters, Card, Installing, Empty, NothingFound }