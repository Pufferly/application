import { AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router";
import { LOADER_NAMES } from "@/renderer/main_window/constants/loader.constant";
import { useInstances } from "@/renderer/main_window/context/instances.context";
import { usePackInstalls } from "@/renderer/main_window/context/pack-installs.context";
import { Instance, InstancesRouteState, Loader, LoaderFilter } from "@/renderer/main_window/interfaces/instance.interface";
import { InstanceCreateLayout } from "@/renderer/main_window/layout/instance-create/instance-create.layout";
import styles from "@/renderer/main_window/routes/instances/instances.module.scss";
import { Instances } from "@/renderer/main_window/routes/instances/instances.parts";
import { WholePixelText } from "@/shared/widget";

export const InstancesRoute = () => {
	const { t } = useTranslation();
	const { state, pathname } = useLocation();
	const navigate = useNavigate();
	const { instances, add } = useInstances();
	const installs = usePackInstalls();
	const isAsked = (state as InstancesRouteState | null)?.isCreating ?? false;
	const [isCreating, setIsCreating] = useState(isAsked);
	const [query, setQuery] = useState("");
	const [loader, setLoader] = useState<LoaderFilter>("all");
	const name = query.trim();
	const isFound = (item: { name: string; loader: Loader }) => (
		(loader === "all" || item.loader === loader) && item.name.toLowerCase().includes(name.toLowerCase())
	);
	const found = instances?.filter(isFound) ?? [];
	const installing = installs.filter(isFound);
	const count = instances?.length ?? 0;
	const hasInstances = instances !== null && count + installs.length > 0;
	const hasFound = found.length + installing.length > 0;

	const showAll = () => {
		setQuery("");
		setLoader("all");
	}

	const show = (instance: Instance) => {
		add(instance);
		showAll();
		setIsCreating(false);
	}

	useEffect(() => {
		if (isAsked) void navigate(pathname, { replace: true });
	}, [isAsked, navigate, pathname]);

	return (
		<section className={styles["instances"]}>
			<header className={styles["instances__header"]}>
				<h1 className={styles["instances__title"]}>
					<WholePixelText>{t("instances.title")}</WholePixelText>
					{count > 0 && <span className={styles["instances__count"]}>{count}</span>}
				</h1>
				{hasInstances && (
					<Instances.Tools
						query={query}
						onSearch={setQuery}
						onCreate={() => setIsCreating(true)}
					/>
				)}
			</header>
			{hasInstances && (
				<Instances.Filters
					loader={loader}
					onSelect={setLoader}
				/>
			)}
			{instances && !hasInstances && <Instances.Empty onCreate={() => setIsCreating(true)} />}
			{hasInstances && !hasFound && (
				<Instances.NothingFound
					text={name || loader === "all" ? t("instances.nothing.query", { query: name }) : t("instances.nothing.loader", { loader: LOADER_NAMES[loader] })}
					onReset={showAll}
				/>
			)}
			{hasInstances && hasFound && (
				<ul className={styles["instances__cards"]}>
					{installing.map(install => (
						<Instances.Installing
							key={install.id}
							install={install}
						/>
					))}
					{found.map((instance, index) => (
						<Instances.Card
							key={instance.id}
							instance={instance}
							index={index}
						/>
					))}
				</ul>
			)}
			<AnimatePresence>
				{isCreating && (
					<InstanceCreateLayout
						onCreated={show}
						onClose={() => setIsCreating(false)}
					/>
				)}
			</AnimatePresence>
		</section>
	);
}

InstancesRoute.displayName = "InstancesRoute";