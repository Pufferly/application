import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Navigate, useParams } from "react-router";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { useInstances } from "@/renderer/main_window/context/instances.context";
import { useInstanceCover } from "@/renderer/main_window/hooks/instance-cover.use";
import { Instance } from "@/renderer/main_window/interfaces/instance.interface";
import styles from "@/renderer/main_window/routes/instance-configure/instance-configure.module.scss";
import { InstanceConfigure } from "@/renderer/main_window/routes/instance-configure/instance-configure.parts";
import { WholePixelText } from "@/shared/widget";

const Sections = ({ instance }: { instance: Instance }) => {
	const { t } = useTranslation();
	const { cover, isReady } = useInstanceCover(instance);
	const [resets, setResets] = useState(0);

	return (
		<section className={styles["instance-configure"]}>
			<header className={styles["instance-configure__header"]}>
				<h1 className={styles["instance-configure__title"]}>
					<WholePixelText>{t("instance-configure.sections.advanced")}</WholePixelText>
				</h1>
			</header>
			{isReady && (
				<InstanceConfigure.Form
					key={resets}
					instance={instance}
					cover={cover}
					onReset={() => setResets(count => count + 1)}
				/>
			)}
			<InstanceConfigure.Delete instance={instance} />
		</section>
	);
}

Sections.displayName = "InstanceConfigureRoute.Sections";

export const InstanceConfigureRoute = () => {
	const { id } = useParams();
	const { instances } = useInstances();
	const instance = instances?.find(item => item.id === id);
	if (!instances) return null;

	return instance ? (
		<Sections
			key={instance.id}
			instance={instance}
		/>
	) : (
		<Navigate
			to={ROUTES.instances}
			replace
		/>
	);
}

InstanceConfigureRoute.displayName = "InstanceConfigureRoute";