import { useState } from "react";
import { useTranslation } from "react-i18next";
import { instancesApi } from "@/api/instances.api";
import { DEFAULT_INSTANCE_ICON } from "@/renderer/main_window/constants/instance.constant";
import { LOADER_NAMES } from "@/renderer/main_window/constants/loader.constant";
import { useCoverChoice } from "@/renderer/main_window/hooks/cover-choice.use";
import { useRequest } from "@/renderer/main_window/hooks/request.use";
import { Instance, Loader } from "@/renderer/main_window/interfaces/instance.interface";
import { Notice } from "@/renderer/main_window/interfaces/notice.interface";
import { useAsyncLoading } from "@/shared/hooks/async-loading.use";

const NO_NOTICE: Notice = { text: null, kind: "warning" }

export const useInstanceCreate = (onCreated: (instance: Instance) => void) => {
	const { t } = useTranslation();
	const [name, setName] = useState("");
	const [icon, setIcon] = useState(DEFAULT_INSTANCE_ICON);
	const [loader, setLoader] = useState<Loader>("vanilla");
	const [chosenMinecraft, setChosenMinecraft] = useState<string | null>(null);
	const [chosenLoaderVersion, setLoaderVersion] = useState<string | null>(null);
	const [isNotSaved, setIsNotSaved] = useState(false);
	const { isLoading: isCreating, load } = useAsyncLoading();
	const cover = useCoverChoice();
	const minecraft = useRequest("minecraft", instancesApi.getMinecraftVersions);
	const minecraftVersion = chosenMinecraft ?? minecraft.value?.[0] ?? null;
	const loaderKey = loader !== "vanilla" && minecraftVersion ? `${loader}/${minecraftVersion}` : null;
	const loaders = useRequest(loaderKey, () => instancesApi.getLoaderVersions(loader, minecraftVersion ?? ""));
	const { versions = [], recommended = null, nearest = null } = loaders.value ?? {};
	const loaderVersion = chosenLoaderVersion ?? recommended ?? versions[0] ?? null;
	const names = { loader: LOADER_NAMES[loader], version: minecraftVersion }
	const isMissing = loaders.value !== null && versions.length === 0;

	const chooseLoader = (next: Loader) => {
		setLoader(next);
		setLoaderVersion(null);
	}

	const chooseMinecraft = (next: string) => {
		setChosenMinecraft(next);
		setLoaderVersion(null);
	}

	const noticeOf = (): Notice => {
		const retry = { text: t("instance-create.retry"), onPress: minecraft.isFailed ? minecraft.retry : loaders.retry }
		if (minecraft.isFailed) return { text: t("instance-create.minecraft-failed"), kind: "error", action: retry }
		if (loaders.isFailed) return { text: t("instance-create.loader-failed", names), kind: "error", action: retry }
		if (isMissing) {
			const take = nearest ? { text: t("instance-create.take", { version: nearest }), onPress: () => chooseMinecraft(nearest) } : undefined;
			return { text: t("instance-create.no-loader", names), kind: "warning", action: take }
		}
		return isNotSaved ? { text: t("instance-create.not-saved"), kind: "error" } : NO_NOTICE;
	}

	const disabledReasonOf = () => {
		if (minecraft.isFailed || loaders.isFailed) return t("instance-create.no-versions");
		if (isMissing) return t("instance-create.no-loader", names);
		if (!name.trim()) return t("instance-create.no-name");
		if (cover.isPreparing) return t("instance-create.cover-preparing");
		return minecraft.isLoading || loaders.isLoading ? t("instance-create.loading") : undefined;
	}

	const disabledReason = disabledReasonOf();

	const create = async () => {
		if (disabledReason !== undefined || !minecraftVersion) return;
		setIsNotSaved(false);
		try {
			const draft = { name, icon, loader, minecraftVersion, loaderVersion: loader === "vanilla" ? null : loaderVersion }
			const instance = await load(() => instancesApi.createInstance(draft, cover.image));
			if (instance) onCreated(instance);
		} catch {
			setIsNotSaved(true);
		}
	}

	return {
		name, icon, cover, loader, minecraft, minecraftVersion, loaders, loaderVersion, versions, recommended, isMissing, isCreating, disabledReason,
		notice: noticeOf(), setName, setIcon, chooseLoader, chooseMinecraft, setLoaderVersion, create
	}
}