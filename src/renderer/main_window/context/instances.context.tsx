import { createContext, PropsWithChildren, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { instancesApi } from "@/api/instances.api";
import { Instance } from "@/renderer/main_window/interfaces/instance.interface";

interface InstancesContextValue {
	instances: Instance[] | null;
	add: (instance: Instance) => void;
	update: (instance: Instance) => void;
	remove: (id: string) => void;
}

const InstancesContext = createContext<InstancesContextValue>({
	instances: null, add: () => undefined, update: () => undefined, remove: () => undefined
});

export const InstancesProvider = ({ children }: PropsWithChildren) => {
	const [instances, setInstances] = useState<Instance[] | null>(null);

	useEffect(() => {
		let isActive = true;
		void instancesApi.getInstances().catch(() => []).then(answer => {
			if (isActive) setInstances(answer);
		});
		return () => {
			isActive = false;
		}
	}, []);

	const add = useCallback((instance: Instance) => setInstances(known => [instance, ...known?.filter(({ id }) => id !== instance.id) ?? []]), []);
	const update = useCallback((instance: Instance) => setInstances(known => known?.map(item => item.id === instance.id ? instance : item) ?? null), []);
	const remove = useCallback((id: string) => setInstances(known => known?.filter(item => item.id !== id) ?? null), []);

	useEffect(() => {
		const listening = instancesApi.onChanged(update);
		return () => void listening.then(stop => stop());
	}, [update]);

	useEffect(() => {
		const listening = instancesApi.onAdded(add);
		return () => void listening.then(stop => stop());
	}, [add]);

	const value = useMemo(() => ({ instances, add, update, remove }), [instances, add, update, remove]);

	return <InstancesContext.Provider value={value}>{children}</InstancesContext.Provider>;
}

InstancesProvider.displayName = "InstancesProvider";

export const useInstances = () => useContext(InstancesContext);