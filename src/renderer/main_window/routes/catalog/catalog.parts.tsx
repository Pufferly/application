import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { instancesApi } from "@/api/instances.api";
import { BoxIcon, CategoryIcon, SearchIcon } from "@/assets/icons/iconly/bold";
import { PACK_LOADERS, PACK_SORTS, PACK_SOURCES } from "@/renderer/main_window/constants/catalog.constant";
import { LOADER_NAMES } from "@/renderer/main_window/constants/loader.constant";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { useRequest } from "@/renderer/main_window/hooks/request.use";
import { CatalogFilters, CatalogPack, PackLoader, PackSort, PackSource } from "@/renderer/main_window/interfaces/catalog.interface";
import styles from "@/renderer/main_window/routes/catalog/catalog.module.scss";
import { dayOf } from "@/renderer/main_window/utils/calendar.util";
import { compactNumberOf } from "@/renderer/main_window/utils/number.util";
import { EmptyStateWidget } from "@/renderer/main_window/widget/empty-state/empty-state.widget";
import { FilterChipsWidget } from "@/renderer/main_window/widget/filter-chips/filter-chips.widget";
import { PackLinkWidget } from "@/renderer/main_window/widget/pack-link/pack-link.widget";
import { Locale } from "@/shared/interfaces/localization.interface";
import { ButtonWidget, SelectWidget } from "@/shared/widget";

const ANY = "any";
const SOURCE_CHIPS = Object.entries(PACK_SOURCES).map(([name, text]) => ({ name: name as PackSource, text }));
const SKELETON_CARDS = [0, 1, 2, 3, 4, 5] as const;

interface FiltersProps {
	filters: CatalogFilters;
	onChange: (filters: CatalogFilters) => void;
}

const Filters = ({ filters, onChange }: FiltersProps) => {
	const { t } = useTranslation();
	const versions = useRequest("minecraft", instancesApi.getMinecraftVersions);
	const { source, minecraftVersion, loader, sort } = filters;

	return (
		<div className={styles["catalog__filters"]}>
			<FilterChipsWidget
				label={t("catalog.source")}
				chips={SOURCE_CHIPS}
				selected={source}
				onSelect={name => onChange({ ...filters, source: name })}
			/>
			<div className={styles["catalog__selects"]}>
				<div className={styles["catalog__select"]}>
					<SelectWidget
						label={t("catalog.version")}
						size="small"
						options={[ANY, ...versions.value ?? []]}
						value={minecraftVersion ?? ANY}
						disabledReason={versions.isFailed ? t("catalog.no-versions") : undefined}
						isLoading={versions.isLoading}
						textOf={version => version === ANY ? t("catalog.any-version") : version}
						onChange={version => onChange({ ...filters, minecraftVersion: version === ANY ? null : version })}
					/>
				</div>
				<div className={styles["catalog__select"]}>
					<SelectWidget
						label={t("catalog.loader")}
						size="small"
						options={[ANY, ...PACK_LOADERS]}
						value={loader ?? ANY}
						textOf={name => name === ANY ? t("catalog.any-loader") : LOADER_NAMES[name as PackLoader]}
						onChange={name => onChange({ ...filters, loader: name === ANY ? null : name as PackLoader })}
					/>
				</div>
				<div className={styles["catalog__select"]}>
					<SelectWidget
						label={t("catalog.sort")}
						size="small"
						options={PACK_SORTS}
						value={sort}
						textOf={name => t(`catalog.sorts.${name}`)}
						onChange={name => onChange({ ...filters, sort: name as PackSort })}
					/>
				</div>
			</div>
		</div>
	);
}

Filters.displayName = "Catalog.Filters";

const Icon = ({ url }: { url: string | null }) => {
	const [isFailed, setIsFailed] = useState(false);

	return (
		<span className={styles["catalog__icon"]}>
			{url && !isFailed ? (
				<img
					src={url}
					alt=""
					loading="lazy"
					draggable={false}
					className={styles["catalog__image"]}
					onError={() => setIsFailed(true)}
				/>
			) : <BoxIcon size={32} />}
		</span>
	);
}

Icon.displayName = "Catalog.Icon";

const Card = ({ pack }: { pack: CatalogPack }) => {
	const { t, i18n } = useTranslation();
	const { title, author, description, icon, downloads, updatedAt, loaders, minecraftVersion } = pack;
	const locale = i18n.language as Locale;
	const updated = new Date(updatedAt);

	return (
		<li className={styles["catalog__item"]}>
			<PackLinkWidget
				pack={pack}
				className={styles["catalog__card"]}
			>
				<Icon url={icon} />
				<span className={styles["catalog__content"]}>
					<span className={styles["catalog__names"]}>
						<strong className={styles["catalog__name"]}>{title}</strong>
						<span className={styles["catalog__author"]}>{author}</span>
					</span>
					<span className={styles["catalog__description"]}>{description}</span>
					<span className={styles["catalog__details"]}>
						{loaders.map(loader => (
							<span
								key={loader}
								style={{ color: `var(--base-color-loader-${loader})` }}
							>
								{LOADER_NAMES[loader]}
							</span>
						))}
						{minecraftVersion && <span>{minecraftVersion}</span>}
						<span>{t("catalog.downloads", { number: compactNumberOf(downloads, locale) })}</span>
						{!Number.isNaN(updated.getTime()) && <span>{t("catalog.updated", { day: dayOf(updated, new Date(), locale, "short") })}</span>}
					</span>
				</span>
			</PackLinkWidget>
		</li>
	);
}

Card.displayName = "Catalog.Card";

const Skeletons = () => (
	<div
		aria-hidden
		className={styles["catalog__cards"]}
	>
		{SKELETON_CARDS.map(card => (
			<div
				key={card}
				className={styles["catalog__card"]}
			>
				<span className={styles["catalog__icon"]} />
				<span className={styles["catalog__content"]}>
					<span className={styles["catalog__line"]} />
					<span className={styles["catalog__line"]} />
					<span className={styles["catalog__line"]} />
				</span>
			</div>
		))}
	</div>
);

Skeletons.displayName = "Catalog.Skeletons";

interface PacksProps {
	packs: CatalogPack[];
	hasMore: boolean;
	status: "loading" | "ready" | "failed";
	onMore: () => void;
}

const Packs = ({ packs, hasMore, status, onMore }: PacksProps) => {
	const { t } = useTranslation();

	return (
		<>
			<ul className={styles["catalog__cards"]}>
				{packs.map(pack => (
					<Card
						key={pack.slug}
						pack={pack}
					/>
				))}
			</ul>
			{hasMore && (
				<ButtonWidget
					text={t(status === "failed" ? "catalog.failed.retry" : "catalog.more")}
					variant="secondary"
					isWide
					isLoading={status === "loading"}
					onPress={onMore}
				/>
			)}
		</>
	);
}

Packs.displayName = "Catalog.Packs";

const Failed = ({ source, onRetry }: { source: PackSource; onRetry: () => void }) => {
	const { t } = useTranslation();
	const navigate = useNavigate();

	return (
		<EmptyStateWidget
			icon={BoxIcon}
			title={t("catalog.failed.title")}
			text={t(source === "modrinth" ? "catalog.failed.text" : "catalog.failed.curseforge")}
		>
			<div className={styles["catalog__actions"]}>
				<ButtonWidget
					text={t("catalog.failed.retry")}
					variant="primary"
					onPress={onRetry}
				/>
				<ButtonWidget
					text={t("catalog.failed.instances")}
					variant="secondary"
					icon={CategoryIcon}
					onPress={() => void navigate(ROUTES.instances)}
				/>
			</div>
		</EmptyStateWidget>
	);
}

Failed.displayName = "Catalog.Failed";

const NothingFound = ({ onReset }: { onReset: () => void }) => {
	const { t } = useTranslation();

	return (
		<EmptyStateWidget
			icon={SearchIcon}
			title={t("catalog.nothing.title")}
			text={t("catalog.nothing.text")}
		>
			<ButtonWidget
				text={t("catalog.nothing.reset")}
				variant="secondary"
				onPress={onReset}
			/>
		</EmptyStateWidget>
	);
}

NothingFound.displayName = "Catalog.NothingFound";

export const Catalog = { Filters, Skeletons, Packs, Failed, NothingFound }