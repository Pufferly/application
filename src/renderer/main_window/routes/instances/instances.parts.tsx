import clsx from "clsx";
import { useTranslation } from "react-i18next";
import { SearchIcon } from "@/assets/icons/custom";
import { BoxIcon, CategoryIcon, PlusIcon } from "@/assets/icons/iconly/bold";
import { LOADER_CHIPS, LOADER_NAMES } from "@/renderer/main_window/constants/loader.constant";
import { useInstanceCover } from "@/renderer/main_window/hooks/instance-cover.use";
import { Instance, LoaderFilter } from "@/renderer/main_window/interfaces/instance.interface";
import styles from "@/renderer/main_window/routes/instances/instances.module.scss";
import { EmptyStateWidget } from "@/renderer/main_window/widget/empty-state/empty-state.widget";
import { FilterChipsWidget } from "@/renderer/main_window/widget/filter-chips/filter-chips.widget";
import { InstanceIconWidget } from "@/renderer/main_window/widget/instance-icon/instance-icon.widget";
import { ButtonWidget, InputSearchWidget } from "@/shared/widget";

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
				size="medium"
				icon={PlusIcon}
				borderRadius="12px"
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
	const { name, icon, loader, minecraftVersion } = instance;
	const { cover, isLoading } = useInstanceCover(instance);

	return (
		<li
			className={clsx(
				styles["instances__card"],
				styles[`instances__card--${loader}`]
			)}
			style={{ animationDelay: `${Math.min(index, LAST_DELAYED_CARD) * CARD_DELAY}s` }}
		>
			<span
				aria-hidden
				className={styles["instances__cover"]}
			>
				{cover ? (
					<img
						src={cover}
						alt=""
						draggable={false}
						className={styles["instances__picture"]}
					/>
				) : !isLoading && [...name][0]?.toUpperCase()}
			</span>
			<div className={styles["instances__content"]}>
				<div className={styles["instances__name-row"]}>
					<InstanceIconWidget
						item={icon}
						size={32}
					/>
					<h2 className={styles["instances__name"]}>{name}</h2>
				</div>
				<p className={styles["instances__details"]}>
					<span className={styles["instances__loader"]}>{LOADER_NAMES[loader]}</span>
					{minecraftVersion}
				</p>
			</div>
		</li>
	);
}

Card.displayName = "Instances.Card";

const Empty = ({ onCreate }: { onCreate: () => void }) => {
	const { t } = useTranslation();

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
					borderRadius="12px"
					onPress={onCreate}
				/>
				<ButtonWidget
					text={t("instances.catalog")}
					variant="secondary"
					icon={BoxIcon}
					borderRadius="12px"
					disabledReason={t("auth.soon")}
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
				borderRadius="12px"
				onPress={onReset}
			/>
		</EmptyStateWidget>
	);
}

NothingFound.displayName = "Instances.NothingFound";

export const Instances = { Tools, Filters, Card, Empty, NothingFound }