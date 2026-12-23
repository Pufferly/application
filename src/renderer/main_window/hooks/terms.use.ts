import { useState } from "react";
import { TERMS_VERSION } from "@/renderer/main_window/constants/sign-up.constant";
import { ApiError } from "@/renderer/main_window/interfaces/api-error.interface";

export const useTerms = () => {
	const [termsVersion, setTermsVersion] = useState(TERMS_VERSION);
	const [isAccepted, setIsAccepted] = useState(false);

	const askAgain = ({ code, version }: ApiError) => {
		if (code !== "terms-outdated" || !version) return;
		setTermsVersion(version);
		setIsAccepted(false);
	}

	return { termsVersion, isAccepted, setIsAccepted, askAgain }
}