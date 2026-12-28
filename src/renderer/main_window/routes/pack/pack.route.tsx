import { AnimatePresence } from "framer-motion";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router";
import { catalogApi } from "@/api/catalog.api";
import { usePackProgress } from "@/renderer/main_window/hooks/pack-progress.use";
import { useRequest } from "@/renderer/main_window/hooks/request.use";
import { useScrollPlace } from "@/renderer/main_window/hooks/scroll-place.use";
import { PackTab } from "@/renderer/main_window/interfaces/catalog.interface";
import { PackInstallLayout } from "@/renderer/main_window/layout/pack-install/pack-install.layout";
import styles from "@/renderer/main_window/routes/pack/pack.module.scss";
import { Pack } from "@/renderer/main_window/routes/pack/pack.parts";
import { latestOf } from "@/renderer/main_window/utils/pack-version.util";
import { TabsWidget } from "@/shared/widget";

export const PackRoute = () => {
	const { t } = useTranslation();
	const { slug = "" } = useParams();
	const ref = useScrollPlace(null);
	const { value: pack, isFailed, retry } = useRequest(slug, () => catalogApi.getPack(slug));
	const versions = useRequest(slug, () => catalogApi.getPackVersions(slug));
	const progress = usePackProgress(slug);
	const [tab, setTab] = useState<PackTab>("description");
	const [chosenId, setChosenId] = useState<string | null>(null);
	const list = versions.value ?? [];
	const latest = latestOf(list);
	const tabs: { value: PackTab; label: string; count?: number }[] = [
		{ value: "description", label: t("pack.tabs.description") },
		{ value: "versions", label: t("pack.tabs.versions"), count: list.length },
		...pack?.gallery.length ? [{ value: "gallery" as const, label: t("pack.tabs.gallery"), count: pack.gallery.length }] : []
	];

	return (
		<section
			ref={ref}
			className={styles["pack"]}
		>
			{isFailed && <Pack.Failed onRetry={retry} />}
			{!isFailed && !pack && <Pack.Skeleton />}
			{pack && (
				<>
					<Pack.Hero pack={pack}>
						<Pack.Actions
							progress={progress}
							versions={versions}
							onInstall={() => setChosenId(latest?.id ?? null)}
						/>
					</Pack.Hero>
					<div className={styles["pack__columns"]}>
						<div className={styles["pack__main"]}>
							<TabsWidget
								label={t("pack.tabs.label")}
								tabs={tabs}
								value={tab}
								onChange={setTab}
							/>
							{tab === "description" && <Pack.Description text={pack.body} />}
							{tab === "versions" && (
								<Pack.Versions
									versions={versions}
									latestId={latest?.id}
									isInstalling={progress.isInstalling}
									onInstall={setChosenId}
								/>
							)}
							{tab === "gallery" && <Pack.Gallery pictures={pack.gallery} />}
						</div>
						<Pack.Facts pack={pack} />
					</div>
					<AnimatePresence>
						{chosenId && (
							<PackInstallLayout
								pack={pack}
								versions={list}
								versionId={chosenId}
								onClose={() => setChosenId(null)}
							/>
						)}
					</AnimatePresence>
				</>
			)}
		</section>
	);
}

PackRoute.displayName = "PackRoute";