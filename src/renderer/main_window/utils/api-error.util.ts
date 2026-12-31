import { TFunction } from "i18next";
import { ApiError } from "@/renderer/main_window/interfaces/api-error.interface";
import { longDate } from "@/renderer/main_window/utils/long-date.util";

const KNOWN = [
	"invalid-credentials", "no-connection", "maintenance", "switched-off", "unauthorized", "reset-expired", "sign-up-expired", "terms-outdated", "email-taken",
	"account-created", "account-in-team", "restore-expired", "account-restored", "microsoft-late", "microsoft-unavailable", "microsoft-down", "microsoft-declined", "microsoft-expired", "microsoft-rejected",
	"mojang-unavailable", "minecraft-refused", "minecraft-not-owned", "xbox-banned", "xbox-child", "xbox-country", "xbox-no-account"
];

export const apiErrorOf = (error: unknown): ApiError => (
	typeof error === "object" && error !== null && "code" in error ? error as ApiError : { code: "server-unavailable" }
);

export const apiErrorText = (t: TFunction, language: string, { code, retryAfter, attemptsLeft, until, reason, email, name }: ApiError): string => {
	if (code === "invalid-input") return t("errors.invalid-credentials");
	if (code === "minecraft-not-owned" && email) return t("errors.minecraft-not-owned-email", { email });
	if (code === "wrong-code" && attemptsLeft) return t("errors.wrong-code", { left: attemptsLeft });
	if (code === "wrong-code" || code === "too-many-attempts" && !retryAfter) return t("errors.no-attempts");
	if (code === "too-many-attempts" && retryAfter) return t("errors.too-many-attempts", { minutes: Math.ceil(retryAfter / 60) });
	if (code === "account-deleting") return t("errors.account-deleting", { name, date: until && longDate(language, until) });
	if (code !== "account-blocked") return t(`errors.${KNOWN.includes(code) ? code : "server-unavailable"}`);
	const date = until && new Date(until).toLocaleString(language, { dateStyle: "long", timeStyle: "short" });
	return t(`errors.blocked${date ? "-until" : ""}${reason ? "-reason" : ""}`, { date, reason });
}