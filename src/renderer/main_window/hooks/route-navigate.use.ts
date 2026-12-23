import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { NavigateOptions, useLocation, useNavigate } from "react-router";

export const useRouteNavigate = () => {
	const navigate = useNavigate();
	const { pathname } = useLocation();
	const [ownPathname] = useState(pathname);
	const hasLeftRef = useRef(false);

	useLayoutEffect(() => {
		if (pathname !== ownPathname) hasLeftRef.current = true;
	}, [pathname, ownPathname]);

	return useCallback((to: string, options?: NavigateOptions) => {
		if (!hasLeftRef.current) void navigate(to, options);
	}, [navigate]);
}