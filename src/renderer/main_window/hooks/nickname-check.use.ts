import { useEffect, useState } from "react";
import { signUpApi } from "@/api/sign-up.api";
import { NICKNAME_CHECK_DELAY } from "@/renderer/main_window/constants/sign-up.constant";
import { nicknameErrorOf } from "@/renderer/main_window/utils/field-errors.util";

export const useNicknameCheck = (nickname: string): boolean => {
	const [taken, setTaken] = useState<string | null>(null);

	useEffect(() => {
		if (nicknameErrorOf(nickname)) return;
		let isActive = true;
		const timer = window.setTimeout(() => {
			signUpApi.isNicknameTaken(nickname).then(isTaken => {
				if (isActive && isTaken) setTaken(nickname);
			}).catch(() => undefined);
		}, NICKNAME_CHECK_DELAY);
		return () => {
			isActive = false;
			window.clearTimeout(timer);
		}
	}, [nickname]);

	return taken === nickname;
}