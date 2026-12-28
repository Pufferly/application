import clsx from "clsx";
import { ChangeEvent, PropsWithChildren, useRef } from "react";
import { useTranslation } from "react-i18next";
import { CloseIcon } from "@/assets/icons/custom";
import { UploadIcon } from "@/assets/icons/iconly/bold";
import { LOADER_CHIPS, LOADER_NAMES } from "@/renderer/main_window/constants/loader.constant";
import { useInstanceCreate } from "@/renderer/main_window/hooks/instance-create.use";
import styles from "@/renderer/main_window/layout/instance-create/instance-create.module.scss";
import { FilterChipsWidget } from "@/renderer/main_window/widget/filter-chips/filter-chips.widget";
import { ButtonWidget, IconButtonWidget, SelectWidget } from "@/shared/widget";

const PICTURES = "image/png, image/jpeg, image/webp, image/gif, image/bmp, image/avif";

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

const Cover = ({ form: { name, loader, cover } }: FormProps) => {
	const { t } = useTranslation();
	const inputRef = useRef<HTMLInputElement>(null);

	const chooseFile = ({ target }: ChangeEvent<HTMLInputElement>) => {
		const file = target.files?.[0];
		target.value = "";
		if (file) void cover.choose(file);
	}

	return (
		<div className={styles["instance-create__cover"]}>
			<div
				className={styles["instance-create__preview"]}
				style={{ background: `var(--base-color-loader-${loader}-bg)` }}
			>
				{cover.image ? (
					<img
						src={cover.image}
						alt=""
						draggable={false}
						className={styles["instance-create__picture"]}
					/>
				) : [...name.trim()][0]?.toUpperCase()}
			</div>
			<ButtonWidget
				text={t(cover.image ? "instance-create.cover-change" : "instance-create.cover")}
				variant="secondary"
				icon={UploadIcon}
				borderRadius="12px"
				isLoading={cover.isPreparing}
				onPress={() => inputRef.current?.click()}
			/>
			<input
				ref={inputRef}
				type="file"
				accept={PICTURES}
				hidden
				onChange={chooseFile}
			/>
			<p
				role="status"
				className={clsx(
					styles["instance-create__cover-text"],
					{
						[styles["instance-create__cover-text--error"]]: cover.isBroken
					}
				)}
			>
				{t(cover.isBroken ? "instance-create.cover-broken" : "instance-create.cover-hint")}
			</p>
			{cover.image && (
				<IconButtonWidget
					icon={CloseIcon}
					label={t("instance-create.cover-remove")}
					onPress={cover.remove}
				/>
			)}
		</div>
	);
}

Cover.displayName = "InstanceCreate.Cover";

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

export const InstanceCreate = { Cover, Field, Loader, Versions }