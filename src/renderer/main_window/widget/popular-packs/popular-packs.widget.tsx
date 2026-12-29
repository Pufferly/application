import { useTranslation } from "react-i18next";
import { usePopularPacks } from "@/renderer/main_window/hooks/popular-packs.use";
import { PopularPacks } from "@/renderer/main_window/widget/popular-packs/popular-packs.parts";
import styles from "@/renderer/main_window/widget/popular-packs/popular-packs.module.scss";

const SKELETON_CARDS = [0, 1, 2] as const;

export const PopularPacksWidget = () => {
	const { t } = useTranslation();
	const packs = usePopularPacks();
	const hasCurseForge = packs === null || packs.some(({ source }) => source === "curseforge");
	if (packs?.length === 0) return null;

	return (
		<section
			aria-busy={packs === null}
			className={styles["popular-packs"]}
		>
			<div className={styles["popular-packs__header"]}>
				<h2 className={styles["popular-packs__title"]}>
					{t("home.popular.title")}
					<span className={styles["popular-packs__source"]}>{t(hasCurseForge ? "home.popular.sources" : "home.popular.source")}</span>
				</h2>
				<PopularPacks.CatalogLink />
			</div>
			<div className={styles["popular-packs__cards"]}>
				{packs === null && SKELETON_CARDS.map(card => <PopularPacks.Skeleton key={card} />)}
				{packs?.map(pack => (
					<PopularPacks.Card
						key={pack.url}
						pack={pack}
					/>
				))}
			</div>
		</section>
	);
}

PopularPacksWidget.displayName = "PopularPacksWidget";