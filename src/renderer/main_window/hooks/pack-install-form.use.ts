import { useState } from "react";
import { packInstallsApi } from "@/api/catalog.api";
import { LONGEST_INSTANCE_NAME } from "@/renderer/main_window/constants/instance.constant";
import { PackDetails } from "@/renderer/main_window/interfaces/catalog.interface";
import { coverFrom } from "@/renderer/main_window/utils/cover.util";

export const usePackInstallForm = ({ slug, title, cover }: PackDetails, firstVersionId: string, onStarted: () => void) => {
	const [name, setName] = useState(() => [...title.trim()].slice(0, LONGEST_INSTANCE_NAME).join("").trim());
	const [versionId, setVersionId] = useState(firstVersionId);
	const [isStarting, setIsStarting] = useState(false);
	const [isFailed, setIsFailed] = useState(false);

	const start = async () => {
		if (isStarting || !name.trim()) return;
		setIsStarting(true);
		setIsFailed(false);
		const picture = cover ? await coverFrom(cover).catch(() => null) : null;
		try {
			await packInstallsApi.install({ slug, versionId, name: name.trim() }, picture);
			onStarted();
		} catch {
			setIsStarting(false);
			setIsFailed(true);
		}
	}

	return { name, setName, versionId, setVersionId, isStarting, isFailed, start }
}