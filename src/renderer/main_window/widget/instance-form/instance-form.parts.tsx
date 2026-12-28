import clsx from "clsx";
import { ChangeEvent, FormEvent, PropsWithChildren, RefObject, useRef } from "react";
import { useTranslation } from "react-i18next";
import { CloseIcon } from "@/assets/icons/custom";
import { UploadIcon } from "@/assets/icons/iconly/bold";
import { LONGEST_INSTANCE_NAME } from "@/renderer/main_window/constants/instance.constant";
import { LOADER_CHIPS, LOADER_NAMES } from "@/renderer/main_window/constants/loader.constant";
import { useInstanceForm } from "@/renderer/main_window/hooks/instance-form.use";
import styles from "@/renderer/main_window/widget/instance-form/instance-form.module.scss";
import { FilterChipsWidget } from "@/renderer/main_window/widget/filter-chips/filter-chips.widget";
import { IconPickerWidget } from "@/renderer/main_window/widget/icon-picker/icon-picker.widget";
import { NoticeWidget } from "@/renderer/main_window/widget/notice/notice.widget";
import { ButtonWidget, IconButtonWidget, InputFloatingWidget, SelectWidget } from "@/shared/widget";

const PICTURES = "image/png, image/jpeg, image/webp, image/gif, image/bmp, image/avif";

interface FormProps {
	form: ReturnType<typeof useInstanceForm>;
}

type BodyProps = PropsWithChildren<FormProps & {
	id: string;
	onSubmit: (event: FormEvent) => void;
}>

const Body = ({ id, form, children, onSubmit }: BodyProps) => (
	<form
		id={id}
		inert={form.isSaving}
		className={styles["instance-form"]}
		onSubmit={onSubmit}
	>
		{children}
	</form>
);

Body.displayName = "InstanceForm.Body";

const Identity = ({ form, nameRef }: FormProps & { nameRef?: RefObject<HTMLInputElement | null> }) => {
	const { t } = useTranslation();

	return (
		<div className={styles["instance-form__identity"]}>
			<IconPickerWidget
				icon={form.icon}
				onSelect={form.setIcon}
			/>
			<div className={styles["instance-form__name"]}>
				<InputFloatingWidget
					ref={nameRef}
					label={t("instance-form.name")}
					name="name"
					value={form.name}
					maxLength={LONGEST_INSTANCE_NAME}
					onChange={form.setName}
				/>
			</div>
		</div>
	);
}

Identity.displayName = "InstanceForm.Identity";

const Message = ({ form }: FormProps) => (
	<div className={styles["instance-form__notice"]}>
		<NoticeWidget {...form.notice} />
	</div>
);

Message.displayName = "InstanceForm.Message";

const Field = ({ caption, children }: PropsWithChildren<{ caption: string }>) => (
	<div className={styles["instance-form__field"]}>
		<span
			aria-hidden
			className={styles["instance-form__caption"]}
		>
			{caption}
		</span>
		{children}
	</div>
);

Field.displayName = "InstanceForm.Field";

const Cover = ({ form: { name, loader, cover }, isPreviewHidden = false }: FormProps & { isPreviewHidden?: boolean }) => {
	const { t } = useTranslation();
	const inputRef = useRef<HTMLInputElement>(null);

	const chooseFile = ({ target }: ChangeEvent<HTMLInputElement>) => {
		const file = target.files?.[0];
		target.value = "";
		if (file) void cover.choose(file);
	}

	return (
		<div className={styles["instance-form__cover"]}>
			{!isPreviewHidden && (
				<div
					className={styles["instance-form__preview"]}
					style={{ background: `var(--base-color-loader-${loader}-bg)` }}
				>
					{cover.image ? (
						<img
							src={cover.image}
							alt=""
							draggable={false}
							className={styles["instance-form__picture"]}
						/>
					) : [...name.trim()][0]?.toUpperCase()}
				</div>
			)}
			<ButtonWidget
				text={t(cover.image ? "instance-form.cover-change" : "instance-form.cover")}
				variant="secondary"
				icon={UploadIcon}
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
					styles["instance-form__cover-text"],
					{
						[styles["instance-form__cover-text--error"]]: cover.isBroken
					}
				)}
			>
				{t(cover.isBroken ? "instance-form.cover-broken" : "instance-form.cover-hint")}
			</p>
			{cover.image && (
				<IconButtonWidget
					icon={CloseIcon}
					label={t("instance-form.cover-remove")}
					onPress={cover.remove}
				/>
			)}
		</div>
	);
}

Cover.displayName = "InstanceForm.Cover";

const Loader = ({ form: { loader, chooseLoader } }: FormProps) => {
	const { t } = useTranslation();

	return (
		<Field caption={t("instance-form.loader")}>
			<FilterChipsWidget
				label={t("instance-form.loader")}
				chips={LOADER_CHIPS}
				selected={loader}
				onSelect={chooseLoader}
			/>
		</Field>
	);
}

Loader.displayName = "InstanceForm.Loader";

const Versions = ({ form }: FormProps) => {
	const { t } = useTranslation();
	const { loader, minecraft, minecraftVersion, loaders, loaderVersion, versions, recommended, isMissing } = form;
	const loaderName = LOADER_NAMES[loader];
	const loaderCaption = t(loader === "vanilla" ? "instance-form.loader-version" : "instance-form.version-of", { loader: loaderName });
	const isWithoutVersions = minecraft.isFailed || loaders.isFailed;

	const reasonOf = () => {
		if (loader === "vanilla") return t("instance-form.vanilla");
		if (isWithoutVersions) return t("instance-form.no-versions");
		return isMissing ? t("instance-form.no-loader", { loader: loaderName, version: minecraftVersion }) : undefined;
	}

	return (
		<div className={styles["instance-form__versions"]}>
			<Field caption={t("instance-form.minecraft-version")}>
				<SelectWidget
					label={t("instance-form.minecraft-version")}
					options={minecraft.value ?? []}
					value={minecraftVersion}
					disabledReason={minecraft.isFailed ? t("instance-form.no-versions") : undefined}
					isLoading={minecraft.isLoading}
					onChange={form.chooseMinecraft}
				/>
			</Field>
			<Field caption={loaderCaption}>
				<SelectWidget
					label={loaderCaption}
					options={versions}
					value={loaderVersion}
					disabledReason={reasonOf()}
					isLoading={loader !== "vanilla" && (minecraft.isLoading || loaders.isLoading)}
					textOf={version => version === recommended ? t("instance-form.recommended", { version }) : version}
					onChange={form.setLoaderVersion}
				/>
			</Field>
		</div>
	);
}

Versions.displayName = "InstanceForm.Versions";

export const InstanceForm = { Body, Identity, Message, Field, Cover, Loader, Versions }