import { createContext, PropsWithChildren, useContext, useEffect, useState } from "react";
import { roleIconsApi } from "@/api/role-icons.api";
import { useLive } from "@/renderer/main_window/context/live.context";
import { RoleIcons } from "@/renderer/main_window/interfaces/account.interface";

const RoleIconsContext = createContext<RoleIcons>({});

export const RoleIconsProvider = ({ children }: PropsWithChildren) => {
	const { status } = useLive();
	const [icons, setIcons] = useState<RoleIcons>({});

	useEffect(() => {
		let isActive = true;
		roleIconsApi.getAll().then(answer => {
			if (isActive) setIcons(answer);
		}).catch(() => undefined);
		return () => {
			isActive = false;
		}
	}, [status]);

	return <RoleIconsContext.Provider value={icons}>{children}</RoleIconsContext.Provider>;
}

RoleIconsProvider.displayName = "RoleIconsProvider";

export const useRoleIcons = (): RoleIcons => useContext(RoleIconsContext);