import { PropsWithChildren } from "react";
import { useTranslation } from "react-i18next";
import { LOADER_CHIPS, LOADER_NAMES } from "@/renderer/main_window/constants/loader.constant";
import { useInstanceCreate } from "@/renderer/main_window/hooks/instance-create.use";
import styles from "@/renderer/main_window/layout/instance-create/instance-create.module.scss";
import { FilterChipsWidget } from "@/renderer/main_window/widget/filter-chips/filter-chips.widget";
import { SelectWidget } from "@/shared/widget";

interface FormProps {
	form: ReturnType<typeof useInstanceCreate>;
}

const Field = ({ caption, children }: PropsWithChildren<{ caption: string }>) => (
	<div className={styles["instance-create__field"]}>
		<span
			aria-hidden
			className={styles["instance-create__caption"]}
		>
			{caption}
		</span>
		{children}
	</div>
);

Field.displayName = "InstanceCreate.Field";

const Loader = ({ form: { loader, chooseLoader } }: FormProps) => {
	const { t } = useTranslation();

	return (
		<Field caption={t("instance-create.loader")}>
			<FilterChipsWidget
				label={t("instance-create.loader")}
				chips={LOADER_CHIPS}
				selected={loader}
				onSelect={chooseLoader}
			/>
		</Field>
	);
}

Loader.displayName = "InstanceCreate.Loader";

const Versions = ({ form }: FormProps) => {
	const { t } = useTranslation();
	const { loader, minecraft, minecraftVersion, loaders, loaderVersion, versions, recommended, isMissing } = form;
	const loaderName = LOADER_NAMES[loader];
	const loaderCaption = t(loader === "vanilla" ? "instance-create.loader-version" : "instance-create.version-of", { loader: loaderName });
	const isWithoutVersions = minecraft.isFailed || loaders.isFailed;

	const reasonOf = () => {
		if (loader === "vanilla") return t("instance-create.vanilla");
		if (isWithoutVersions) return t("instance-create.no-versions");
		return isMissing ? t("instance-create.no-loader", { loader: loaderName, version: minecraftVersion }) : undefined;
	}

	return (
		<div className={styles["instance-create__versions"]}>
			<Field caption={t("instance-create.minecraft-version")}>
				<SelectWidget
					label={t("instance-create.minecraft-version")}
					options={minecraft.value ?? []}
					value={minecraftVersion}
					disabledReason={minecraft.isFailed ? t("instance-create.no-versions") : undefined}
					isLoading={minecraft.isLoading}
					onChange={form.chooseMinecraft}
				/>
			</Field>
			<Field caption={loaderCaption}>
				<SelectWidget
					label={loaderCaption}
					options={versions}
					value={loader === "vanilla" ? null : loaderVersion}
					disabledReason={reasonOf()}
					isLoading={loader !== "vanilla" && (minecraft.isLoading || loaders.isLoading)}
					textOf={version => version === recommended ? t("instance-create.recommended", { version }) : version}
					onChange={form.setLoaderVersion}
				/>
			</Field>
		</div>
	);
}

Versions.displayName = "InstanceCreate.Versions";

export const InstanceCreate = { Field, Loader, Versions }