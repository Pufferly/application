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

export interface SavedInstance {
	instance: Instance;
	cover: string | null;
}

export const useInstanceForm = (saved: SavedInstance | undefined, onSaved: (instance: Instance) => void) => {
	const known = saved?.instance;
	const { t } = useTranslation();
	const [name, setName] = useState(known?.name ?? "");
	const [icon, setIcon] = useState(known?.icon ?? DEFAULT_INSTANCE_ICON);
	const [loader, setLoader] = useState<Loader>(known?.loader ?? "vanilla");
	const [chosenMinecraft, setChosenMinecraft] = useState(known?.minecraftVersion ?? null);
	const [chosenLoaderVersion, setLoaderVersion] = useState(known?.loaderVersion ?? null);
	const [isNotSaved, setIsNotSaved] = useState(false);
	const [isSaved, setIsSaved] = useState(false);
	const { isLoading: isSaving, load } = useAsyncLoading();
	const cover = useCoverChoice(saved?.cover ?? null);
	const minecraft = useRequest("minecraft", instancesApi.getMinecraftVersions);
	const minecraftVersion = chosenMinecraft ?? minecraft.value?.[0] ?? null;
	const loaderKey = loader !== "vanilla" && minecraftVersion ? `${loader}/${minecraftVersion}` : null;
	const loaders = useRequest(loaderKey, () => instancesApi.getLoaderVersions(loader, minecraftVersion ?? ""));
	const { versions = [], recommended = null, nearest = null } = loaders.value ?? {};
	const loaderVersion = loader === "vanilla" ? null : chosenLoaderVersion ?? recommended ?? versions[0] ?? null;
	const names = { loader: LOADER_NAMES[loader], version: minecraftVersion }
	const isMissing = loaders.value !== null && versions.length === 0;
	const isSameGame = known?.loader === loader && known.minecraftVersion === minecraftVersion && known.loaderVersion === loaderVersion;
	const isSame = isSameGame && known.name === name.trim() && known.icon === icon && saved?.cover === cover.image;

	const chooseLoader = (next: Loader) => {
		setLoader(next);
		setLoaderVersion(null);
	}

	const chooseMinecraft = (next: string) => {
		setChosenMinecraft(next);
		setLoaderVersion(null);
	}

	const noticeOf = (): Notice => {
		const retry = { text: t("instance-form.retry"), onPress: minecraft.isFailed ? minecraft.retry : loaders.retry }
		if (minecraft.isFailed) return { text: t("instance-form.minecraft-failed"), kind: "error", action: retry }
		if (loaders.isFailed) return { text: t("instance-form.loader-failed", names), kind: "error", action: retry }
		if (isMissing) {
			const take = nearest ? { text: t("instance-form.take", { version: nearest }), onPress: () => chooseMinecraft(nearest) } : undefined;
			return { text: t("instance-form.no-loader", names), kind: "warning", action: take }
		}
		return isNotSaved ? { text: t("instance-form.not-saved"), kind: "error" } : NO_NOTICE;
	}

	const gameReasonOf = () => {
		if (minecraft.isFailed || loaders.isFailed) return t("instance-form.no-versions");
		if (isMissing) return t("instance-form.no-loader", names);
		return minecraft.isLoading || loaders.isLoading ? t("instance-form.loading") : undefined;
	}

	const disabledReasonOf = () => {
		if (!name.trim()) return t("instance-form.no-name");
		if (cover.isPreparing) return t("instance-form.cover-preparing");
		if (isSame) return t("instance-form.same");
		return isSameGame ? undefined : gameReasonOf();
	}

	const disabledReason = disabledReasonOf();

	const save = async () => {
		if (disabledReason !== undefined || !minecraftVersion) return;
		setIsNotSaved(false);
		try {
			const draft = { name, icon, loader, minecraftVersion, loaderVersion }
			const instance = await load(() => known ? instancesApi.updateInstance(known.id, draft, cover.image) : instancesApi.createInstance(draft, cover.image));
			if (!instance) return;
			setIsSaved(true);
			onSaved(instance);
		} catch {
			setIsNotSaved(true);
		}
	}

	return {
		name, icon, cover, loader, minecraft, minecraftVersion, loaders, loaderVersion, versions, recommended, isMissing, isSaving, isSame, isSaved: isSaved && isSame, disabledReason,
		notice: noticeOf(), setName, setIcon, chooseLoader, chooseMinecraft, setLoaderVersion, save
	}
}