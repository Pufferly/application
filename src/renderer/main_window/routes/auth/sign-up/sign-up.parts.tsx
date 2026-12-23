import { Trans, useTranslation } from "react-i18next";
import styles from "@/renderer/main_window/routes/auth/sign-up/sign-up.module.scss";
import { legalUrl } from "@/renderer/main_window/utils/legal-links.util";
import { Locale } from "@/shared/interfaces/localization.interface";
import { CheckboxWidget } from "@/shared/widget";

const Terms = ({ isAccepted, onChange }: { isAccepted: boolean; onChange: (isAccepted: boolean) => void }) => {
	const { t, i18n } = useTranslation();
	const locale = i18n.language as Locale;

	const linkTo = (document: "terms" | "privacy") => (
		<a
			href={legalUrl(locale, document)}
			target="_blank"
			rel="noreferrer"
		/>
	);

	return (
		<div className={styles["sign-up__terms"]}>
			<CheckboxWidget
				isChecked={isAccepted}
				onChange={onChange}
			>
				<Trans
					t={t}
					i18nKey="sign-up.terms"
					components={{ terms: linkTo("terms"), privacy: linkTo("privacy") }}
				/>
			</CheckboxWidget>
		</div>
	);
}

Terms.displayName = "SignUp.Terms";

export const SignUp = { Terms }