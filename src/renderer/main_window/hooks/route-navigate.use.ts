import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { NavigateOptions, useLocation, useNavigate } from "react-router";

export const useRouteNavigate = () => {
	const navigate = useNavigate();
	const { pathname } = useLocation();
	const [ownPathname] = useState(pathname);
	const hasLeftRef = useRef(false);
	const navigateRef = useRef(navigate);

	useLayoutEffect(() => {
		navigateRef.current = navigate;
		if (pathname !== ownPathname) hasLeftRef.current = true;
	}, [navigate, pathname, ownPathname]);

	return useCallback((to: string, options?: NavigateOptions) => {
		if (!hasLeftRef.current) void navigateRef.current(to, options);
	}, []);
}