import { useTranslation } from "react-i18next";
import { generatePath, useNavigate } from "react-router";
import { ArrowRightCircleIcon, SettingIcon } from "@/assets/icons/iconly/bulk";
import { LOADER_NAMES } from "@/renderer/main_window/constants/loader.constant";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { useInstanceCover } from "@/renderer/main_window/hooks/instance-cover.use";
import { Instance as SavedInstance } from "@/renderer/main_window/interfaces/instance.interface";
import styles from "@/renderer/main_window/routes/instance/instance.module.scss";
import { InstanceIconWidget } from "@/renderer/main_window/widget/instance-icon/instance-icon.widget";
import { ButtonWidget } from "@/shared/widget";

const TITLE_ICON_SIZE = 56;

interface InstanceProps {
	instance: SavedInstance;
}

const Backdrop = ({ instance }: InstanceProps) => {
	const { cover, isReady } = useInstanceCover(instance);

	return (
		<div
			aria-hidden
			className={styles["instance__backdrop"]}
			style={{ background: `var(--base-color-loader-${instance.loader}-bg)` }}
		>
			{cover ? (
				<img
					src={cover}
					alt=""
					draggable={false}
					className={styles["instance__picture"]}
				/>
			) : isReady && <span className={styles["instance__letter"]}>{[...instance.name][0]?.toUpperCase()}</span>}
		</div>
	);
}

Backdrop.displayName = "Instance.Backdrop";

const Tags = ({ instance: { loader, loaderVersion, minecraftVersion } }: InstanceProps) => (
	<ul className={styles["instance__tags"]}>
		<li
			className={styles["instance__tag"]}
			style={{ color: `var(--base-color-loader-${loader})` }}
		>
			{[LOADER_NAMES[loader], loaderVersion].filter(Boolean).join(" ")}
		</li>
		<li className={styles["instance__tag"]}>{`Minecraft ${minecraftVersion}`}</li>
	</ul>
);

Tags.displayName = "Instance.Tags";

const Title = ({ instance: { name, icon } }: InstanceProps) => (
	<div className={styles["instance__title-row"]}>
		<InstanceIconWidget
			item={icon}
			size={TITLE_ICON_SIZE}
		/>
		<h1 className={styles["instance__title"]}>{name}</h1>
	</div>
);

Title.displayName = "Instance.Title";

const Actions = ({ instance: { id } }: InstanceProps) => {
	const { t } = useTranslation();
	const navigate = useNavigate();

	return (
		<div className={styles["instance__actions"]}>
			<ButtonWidget
				text={t("instance.play")}
				variant="primary"
				size="medium"
				icon={ArrowRightCircleIcon}
				disabledReason={t("instance.play-soon")}
			/>
			<ButtonWidget
				text={t("instance.configure")}
				variant="secondary"
				size="medium"
				icon={SettingIcon}
				onPress={() => void navigate(generatePath(ROUTES.instanceConfigure, { id }))}
			/>
		</div>
	);
}

Actions.displayName = "Instance.Actions";

export const Instance = { Backdrop, Tags, Title, Actions }