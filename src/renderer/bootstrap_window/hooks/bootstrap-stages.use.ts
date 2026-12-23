import { useEffect, useState } from "react";
import { bootstrapApi } from "@/api/bootstrap.api";
import { BootstrapState } from "@/renderer/bootstrap_window/interfaces/bootstrap.interface";

export const useBootstrapStages = (): BootstrapState => {
	const [state, setState] = useState<BootstrapState>({ stage: "starting", progress: 0, download: null, error: null });

	useEffect(() => {
		let isActive = true;
		let hasEvent = false;
		const listening = bootstrapApi.onState(next => {
			hasEvent = true;
			if (isActive) setState(next);
		});
		void listening.then(bootstrapApi.getState).then(current => {
			if (isActive && !hasEvent) setState(current);
		});
		return () => {
			isActive = false;
			void listening.then(stop => stop());
		}
	}, []);

	return state;
}