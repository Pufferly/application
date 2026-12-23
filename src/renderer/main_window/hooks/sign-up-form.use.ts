import { useState } from "react";
import { useTranslation } from "react-i18next";
import { signUpApi } from "@/api/sign-up.api";
import { RESEND_DELAY } from "@/renderer/main_window/constants/auth.constant";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { EMPTY_DRAFT, TERMS_VERSION } from "@/renderer/main_window/constants/sign-up.constant";
import { useAuthRequest } from "@/renderer/main_window/hooks/auth-request.use";
import { useNicknameCheck } from "@/renderer/main_window/hooks/nickname-check.use";
import { useRouteNavigate } from "@/renderer/main_window/hooks/route-navigate.use";
import { ApiError } from "@/renderer/main_window/interfaces/api-error.interface";
import { SignUpCodeState, SignUpState } from "@/renderer/main_window/interfaces/auth-state.interface";
import { SignUpErrors, SignUpField, SignUpValues } from "@/renderer/main_window/interfaces/sign-up.interface";
import { formatBirthDate, isoDateOf } from "@/renderer/main_window/utils/birth-date.util";
import { secondsAfter } from "@/renderer/main_window/utils/countdown.util";
import { birthDateErrorOf, emailErrorOf, nicknameErrorOf, passwordErrorOf } from "@/renderer/main_window/utils/field-errors.util";
import { Locale } from "@/shared/interfaces/localization.interface";

const MAIL_LOCALES: Record<Locale, string> = { en: "en_US", ru: "ru_RU", uk: "uk_UA" }

const errorsOf = ({ email, nickname, birthDate, password }: SignUpValues): SignUpErrors => ({
	email: emailErrorOf(email),
	nickname: nicknameErrorOf(nickname),
	birthDate: birthDateErrorOf(birthDate),
	password: passwordErrorOf(password)
});

const fieldErrorsFrom = (code?: string): SignUpErrors => {
	if (code === "nickname-taken") return { nickname: code }
	if (code === "too-young") return { birthDate: code }
	if (code === "invalid-input") return { email: "wrong-email" }
	return {}
}

const isFieldError = (code?: string): boolean => Object.keys(fieldErrorsFrom(code)).length > 0;

export const useSignUpForm = (initial: SignUpState | null) => {
	const { i18n } = useTranslation();
	const navigate = useRouteNavigate();
	const [values, setValues] = useState<SignUpValues>({ ...EMPTY_DRAFT, ...initial?.draft, password: "" });
	const [errors, setErrors] = useState(() => fieldErrorsFrom(initial?.error?.code));
	const [termsVersion, setTermsVersion] = useState(TERMS_VERSION);
	const [isAccepted, setIsAccepted] = useState(false);
	const { error, setError, isLoading, send } = useAuthRequest(isFieldError(initial?.error?.code) ? null : initial?.error);
	const isNicknameTaken = useNicknameCheck(values.nickname.trim());

	const start = async () => {
		const email = values.email.trim();
		const nickname = values.nickname.trim();
		const { pendingToken } = await signUpApi.start({
			email,
			nickname,
			password: values.password,
			birthDate: isoDateOf(values.birthDate) ?? "",
			locale: MAIL_LOCALES[i18n.language as Locale],
			termsVersion
		});
		const draft = { email, nickname, birthDate: values.birthDate }
		const state: SignUpCodeState = { email, token: pendingToken, resendAt: secondsAfter(RESEND_DELAY), draft }
		navigate(ROUTES.signUpCode, { state });
	}

	const showError = (problem: ApiError) => {
		if (isFieldError(problem.code)) {
			setErrors(fieldErrorsFrom(problem.code));
			return;
		}
		if (problem.code === "terms-outdated" && problem.version) {
			setTermsVersion(problem.version);
			setIsAccepted(false);
		}
		setError(problem);
	}

	const change = (field: SignUpField) => (value: string) => {
		setValues(current => ({ ...current, [field]: field === "birthDate" ? formatBirthDate(value) : value }));
		setErrors(current => ({ ...current, [field]: null }));
		setError(null);
	}

	return {
		values, error, isLoading, isAccepted, change,
		errors: { ...errors, nickname: errors.nickname ?? (isNicknameTaken ? "nickname-taken" : null) },
		isFilled: Object.values(values).every(value => value.trim() !== ""),
		accept: (next: boolean) => {
			setIsAccepted(next);
			setError(null);
		},
		submit: () => {
			const found = errorsOf(values);
			setErrors(found);
			if (!isNicknameTaken && !Object.values(found).some(Boolean)) void send(start, undefined, showError);
		}
	}
}