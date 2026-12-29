import { useTranslation } from "react-i18next";
import { ALL_PACKS } from "@/renderer/main_window/constants/catalog.constant";
import { useCatalogFilters } from "@/renderer/main_window/hooks/catalog-filters.use";
import { useCatalog } from "@/renderer/main_window/hooks/catalog.use";
import { useScrollPlace } from "@/renderer/main_window/hooks/scroll-place.use";
import styles from "@/renderer/main_window/routes/catalog/catalog.module.scss";
import { Catalog } from "@/renderer/main_window/routes/catalog/catalog.parts";
import { InputSearchWidget, WholePixelText } from "@/shared/widget";

export const CatalogRoute = () => {
	const { t } = useTranslation();
	const { filters, choose } = useCatalogFilters();
	const ref = useScrollPlace("catalog");
	const { packs, hasMore, status, load } = useCatalog(filters);
	const isEmpty = packs.length === 0;

	return (
		<section
			ref={ref}
			className={styles["catalog"]}
		>
			<header className={styles["catalog__header"]}>
				<h1 className={styles["catalog__title"]}>
					<WholePixelText>{t("catalog.title")}</WholePixelText>
				</h1>
				<div className={styles["catalog__search"]}>
					<InputSearchWidget
						value={filters.text}
						label={t("catalog.search")}
						clearLabel={t("catalog.clear")}
						onChange={text => choose({ ...filters, text })}
					/>
				</div>
			</header>
			<Catalog.Filters
				filters={filters}
				onChange={choose}
			/>
			{isEmpty && status === "loading" && <Catalog.Skeletons />}
			{isEmpty && status === "failed" && (
				<Catalog.Failed
					source={filters.source}
					onRetry={load}
				/>
			)}
			{isEmpty && status === "ready" && <Catalog.NothingFound onReset={() => choose({ ...ALL_PACKS, source: filters.source })} />}
			{!isEmpty && (
				<Catalog.Packs
					packs={packs}
					hasMore={hasMore}
					status={status}
					onMore={load}
				/>
			)}
		</section>
	);
}

CatalogRoute.displayName = "CatalogRoute";