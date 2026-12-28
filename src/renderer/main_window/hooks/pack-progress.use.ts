import { packInstallsApi } from "@/api/catalog.api";
import { useGameActivity } from "@/renderer/main_window/context/game.context";
import { useInstances } from "@/renderer/main_window/context/instances.context";
import { usePackInstalls } from "@/renderer/main_window/context/pack-installs.context";
import { GameActivity } from "@/renderer/main_window/interfaces/game.interface";

const PREPARING: GameActivity = { kind: "preparing" }

export const usePackProgress = (slug: string) => {
	const install = usePackInstalls().find(item => item.slug === slug);
	const activity = useGameActivity(install?.id ?? "") ?? PREPARING;
	const { instances } = useInstances();

	return {
		activity: install ? activity : null,
		isInstalling: install !== undefined && activity.kind !== "failed",
		installed: instances?.find(({ pack }) => pack?.slug === slug) ?? null,
		stop: () => {
			if (install) void packInstallsApi.stop(install.id).catch(() => undefined);
		}
	}
}