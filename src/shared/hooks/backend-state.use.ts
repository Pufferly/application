import { useEffect, useState } from "react";

interface BackendStateApi<State> {
	getState: () => Promise<State>;
	onState: (callback: (state: State) => void) => Promise<() => void>;
}

export const useBackendState = <State>(api: BackendStateApi<State>, initial: State): State => {
	const [state, setState] = useState(initial);

	useEffect(() => {
		let isActive = true;
		let hasEvent = false;
		const listening = api.onState(next => {
			hasEvent = true;
			if (isActive) setState(next);
		});
		void listening.then(api.getState).then(current => {
			if (isActive && !hasEvent) setState(current);
		});
		return () => {
			isActive = false;
			void listening.then(stop => stop());
		}
	}, [api]);

	return state;
}