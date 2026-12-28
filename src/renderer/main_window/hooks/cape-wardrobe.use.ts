import { useState } from "react";
import { useTranslation } from "react-i18next";
import { capesApi } from "@/api/capes.api";
import { useLastChoice } from "@/renderer/main_window/hooks/last-choice.use";
import { useRequest } from "@/renderer/main_window/hooks/request.use";
import { useTextureDelete } from "@/renderer/main_window/hooks/texture-delete.use";
import { Cape, Capes } from "@/renderer/main_window/interfaces/capes.interface";
import { capeFileUrl, skinErrorText } from "@/renderer/main_window/utils/skins.util";
import { useAsyncLoading } from "@/shared/hooks/async-loading.use";

const known = new Map<string, Capes>();

export const useCapeWardrobe = (playerId: string) => {
	const { t, i18n } = useTranslation();
	const [list, setList] = useState(known.get(playerId) ?? null);
	const [problem, setProblem] = useState<string | null>(null);
	const [addError, setAddError] = useState<string | null>(null);
	const { isLoading: isAdding, load } = useAsyncLoading();

	const save = (capes: Capes) => {
		known.set(playerId, capes);
		setList(capes);
	}

	const update = (change: (capes: Cape[]) => Cape[]) => {
		const current = known.get(playerId);
		if (current) save({ ...current, capes: change(current.capes) });
	}

	const { isFailed, retry } = useRequest(`capes:${playerId}`, async () => {
		try {
			save(await capesApi.getCapes());
			return true;
		} catch (reason) {
			setProblem(skinErrorText(t, i18n.language, reason));
			throw reason;
		}
	});

	const { chosen, error, choose } = useLastChoice<Cape | null>(async cape => {
		await capesApi.wear(cape?.id ?? null);
		update(capes => capes.map(known => ({ ...known, isWorn: known.id === cape?.id })));
	});
	const worn = chosen ? chosen.item : list?.capes.find(({ isWorn }) => isWorn) ?? null;

	const wear = (cape: Cape | null) => {
		setAddError(null);
		if (cape?.id !== worn?.id) void choose(cape);
	}

	const add = async (file: File) => {
		setAddError(null);
		const image = await capeFileUrl(file).catch(() => null);
		if (!image) {
			setAddError(t("skins.errors.cape-broken"));
			return;
		}
		try {
			const cape = await load(() => capesApi.add(image));
			if (!cape) return;
			update(capes => [cape, ...capes.filter(({ id }) => id !== cape.id)]);
			wear(cape);
		} catch (reason) {
			setAddError(skinErrorText(t, i18n.language, reason));
		}
	}

	const deleting = useTextureDelete(capesApi.remove, id => {
		setAddError(null);
		update(capes => capes.filter(cape => cape.id !== id));
	});

	return { list, worn, problem: isFailed && !list ? problem : null, error: error ?? addError, isAdding, deleting, wear, add, retry }
}