import { TFunction } from "i18next";
import { ApiError } from "@/renderer/main_window/interfaces/api-error.interface";

const KNOWN = ["invalid-credentials", "no-connection", "maintenance", "switched-off", "unauthorized"];

export const apiErrorOf = (error: unknown): ApiError => (
	typeof error === "object" && error !== null && "code" in error ? error as ApiError : { code: "server-unavailable" }
);

export const apiErrorText = (t: TFunction, language: string, { code, retryAfter = 60, until, reason }: ApiError): string => {
	if (code === "invalid-input") return t("errors.invalid-credentials");
	if (code === "too-many-attempts") return t("errors.too-many-attempts", { minutes: Math.ceil(retryAfter / 60) });
	if (code !== "account-blocked") return t(`errors.${KNOWN.includes(code) ? code : "server-unavailable"}`);
	const date = until && new Date(until).toLocaleString(language, { dateStyle: "long", timeStyle: "short" });
	return t(`errors.blocked${date ? "-until" : ""}${reason ? "-reason" : ""}`, { date, reason });
}