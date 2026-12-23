import { BootstrapDownload, BootstrapStage } from "@/renderer/bootstrap_window/interfaces/bootstrap.interface";

const MEGABYTE = 1024 * 1024;

export const isUpdating = (stage: BootstrapStage): boolean => stage === "updates-downloading" || stage === "updates-installing";

export const megabytesOf = ({ done, total }: BootstrapDownload) => ({
	done: Math.floor(done / MEGABYTE),
	total: Math.max(Math.round(total / MEGABYTE), 1)
});