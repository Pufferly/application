import { createContext, PropsWithChildren, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { settingsApi } from "@/api/settings.api";
import { SAVE_DELAY } from "@/renderer/main_window/constants/settings.constant";
import { Settings, SettingsInfo } from "@/renderer/main_window/interfaces/settings.interface";

interface SettingsContextValue {
	info: SettingsInfo | null;
	change: (part: Partial<Settings>) => void;
}

const SettingsContext = createContext<SettingsContextValue>({ info: null, change: () => undefined });

export const SettingsProvider = ({ children }: PropsWithChildren) => {
	const [info, setInfo] = useState<SettingsInfo | null>(null);
	const isChanged = useRef(false);
	const settings = info?.settings;

	useEffect(() => {
		settingsApi.get().then(setInfo).catch(() => undefined);
	}, []);

	useEffect(() => {
		if (!settings || !isChanged.current) return;
		const timer = window.setTimeout(() => void settingsApi.save(settings).catch(() => undefined), SAVE_DELAY);
		return () => window.clearTimeout(timer);
	}, [settings]);

	const change = useCallback((part: Partial<Settings>) => {
		isChanged.current = true;
		setInfo(current => current && { ...current, settings: { ...current.settings, ...part } });
	}, []);

	const value = useMemo(() => ({ info, change }), [info, change]);

	return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

SettingsProvider.displayName = "SettingsProvider";

export const useSettings = () => useContext(SettingsContext);