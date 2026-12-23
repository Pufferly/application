import { useState } from "react";
import { useLocation } from "react-router";

export const useRouteState = <State>(): State | null => {
	const location = useLocation();
	const [state] = useState(() => location.state as State | null);
	return state;
}