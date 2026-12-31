import { useCallback } from "react";
import { generatePath, matchPath, useLocation, useNavigate } from "react-router";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { useEscape } from "@/shared/hooks/escape.use";

const previousOf = (pathname: string): string | null => {
	const id = matchPath(ROUTES.instanceConfigure, pathname)?.params.id;
	if (id) return generatePath(ROUTES.instance, { id });
	if (matchPath(ROUTES.account, pathname)) return ROUTES.home;
	if (matchPath(ROUTES.catalogPack, pathname)) return ROUTES.catalog;
	return matchPath(ROUTES.instance, pathname) ? ROUTES.instances : null;
}

export const useTitleBack = (isAvailable: boolean, isPanelOpen: boolean) => {
	const navigate = useNavigate();
	const previous = previousOf(useLocation().pathname);
	const goBack = useCallback(() => void navigate(previous ?? ROUTES.home), [navigate, previous]);
	const back = isAvailable && previous ? goBack : undefined;
	useEscape(isPanelOpen ? undefined : back);
	return back;
}