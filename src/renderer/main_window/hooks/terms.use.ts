import { useEffect, useRef, useState } from "react";
import { signUpApi } from "@/api/sign-up.api";
import { ApiError } from "@/renderer/main_window/interfaces/api-error.interface";

export const useTerms = () => {
	const version = useRef<string | null>(null);
	const [isAccepted, setIsAccepted] = useState(false);

	const termsVersion = async (): Promise<string> => {
		version.current ??= await signUpApi.termsVersion();
		return version.current;
	}

	const askAgain = ({ code, version: next }: ApiError) => {
		if (code !== "terms-outdated" || !next) return;
		version.current = next;
		setIsAccepted(false);
	}

	useEffect(() => {
		termsVersion().catch(() => undefined);
	}, []);

	return { termsVersion, isAccepted, setIsAccepted, askAgain }
}