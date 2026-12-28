import { Navigate, useParams } from "react-router";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { useInstances } from "@/renderer/main_window/context/instances.context";
import styles from "@/renderer/main_window/routes/instance/instance.module.scss";
import { Instance } from "@/renderer/main_window/routes/instance/instance.parts";

export const InstanceRoute = () => {
	const { id } = useParams();
	const { instances } = useInstances();
	const instance = instances?.find(item => item.id === id);
	if (!instances) return null;

	return instance ? (
		<section
			className={styles["instance"]}
			data-full-width
		>
			<Instance.Backdrop
				key={instance.id}
				instance={instance}
			/>
			<div className={styles["instance__hero"]}>
				<Instance.Tags instance={instance} />
				<Instance.Title instance={instance} />
				<Instance.Actions instance={instance} />
			</div>
			<Instance.Stats instance={instance} />
		</section>
	) : (
		<Navigate
			to={ROUTES.instances}
			replace
		/>
	);
}

InstanceRoute.displayName = "InstanceRoute";