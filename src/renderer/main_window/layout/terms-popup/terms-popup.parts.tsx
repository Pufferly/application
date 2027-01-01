import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { accountApi } from "@/api/account.api";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { Terms, TermsChange } from "@/renderer/main_window/interfaces/account.interface";
import styles from "@/renderer/main_window/layout/terms-popup/terms-popup.module.scss";
import { apiErrorOf, apiErrorText } from "@/renderer/main_window/utils/api-error.util";
import { PopupWidget } from "@/renderer/main_window/widget/popup/popup.widget";
import { TermsWidget } from "@/renderer/main_window/widget/terms/terms.widget";
import { useAsyncLoading } from "@/shared/hooks/async-loading.use";
import { Locale } from "@/shared/interfaces/localization.interface";
import { legalUrl } from "@/shared/utils/site-links.util";
import { ButtonWidget, FieldErrorWidget } from "@/shared/widget";

const DOCUMENTS = ["terms", "privacy"] as const;

const Changes = ({ changes }: { changes: TermsChange[] }) => {
	const locale = useTranslation().i18n.language as Locale;
	if (changes.length === 0) return null;

	return (
		<ul className={styles["terms-popup__changes"]}>
			{changes.map(({ title, text }) => (
				<li key={title.en}>
					<p className={styles["terms-popup__change-title"]}>{title[locale]}</p>
					<p className={styles["terms-popup__change-text"]}>{text[locale]}</p>
				</li>
			))}
		</ul>
	);
}

Changes.displayName = "TermsPopup.Changes";

const Notice = ({ terms: { version, changes }, onClose }: { terms: Terms; onClose: () => void }) => {
	const { t, i18n } = useTranslation();
	const date = new Date(version).toLocaleDateString(i18n.language, { day: "numeric", month: "long", timeZone: "UTC" });

	return (
		<PopupWidget
			title={t("terms.notice.title", { date })}
			text={t(`terms.notice.${changes.length > 0 ? "text-changes" : "text"}`)}
			actions={
				<>
					<div className={styles["terms-popup__links"]}>
						{DOCUMENTS.map(document => (
							<a
								key={document}
								href={legalUrl(i18n.language as Locale, document)}
								target="_blank"
								rel="noreferrer"
								className={styles["terms-popup__link"]}
							>
								{t(`settings.links.${document}`)}
							</a>
						))}
					</div>
					<ButtonWidget
						text={t("terms.notice.agree")}
						variant="primary"
						onPress={onClose}
					/>
				</>
			}
			onClose={onClose}
		>
			<Changes changes={changes} />
		</PopupWidget>
	);
}

Notice.displayName = "TermsPopup.Notice";

const Consent = ({ terms: { version, changes } }: { terms: Terms }) => {
	const { t, i18n } = useTranslation();
	const { isLoading, load } = useAsyncLoading();
	const [isAccepted, setIsAccepted] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const accept = () => load(async () => {
		setError(null);
		await accountApi.acceptTerms(version).catch(problem => setError(apiErrorText(t, i18n.language, apiErrorOf(problem))));
	});

	return (
		<PopupWidget
			title={t("terms.consent.title")}
			text={t(`terms.consent.${changes.length > 0 ? "text-changes" : "text"}`)}
			actions={
				<>
					<Link
						to={ROUTES.account}
						className={styles["terms-popup__link"]}
					>
						{t("terms.consent.delete")}
					</Link>
					<ButtonWidget
						text={t("terms.consent.sign-out")}
						variant="secondary"
						isDisabled={isLoading}
						onPress={() => void accountApi.signOut()}
					/>
					<ButtonWidget
						text={t("terms.consent.agree")}
						variant="primary"
						disabledReason={isAccepted ? undefined : t("terms.consent.reason")}
						isLoading={isLoading}
						onPress={() => void accept()}
					/>
				</>
			}
		>
			<Changes changes={changes} />
			<TermsWidget
				text="terms.accept"
				isAccepted={isAccepted}
				onChange={setIsAccepted}
			/>
			<FieldErrorWidget
				id="terms-error"
				text={error}
			/>
		</PopupWidget>
	);
}

Consent.displayName = "TermsPopup.Consent";

export const TermsPopup = { Notice, Consent }