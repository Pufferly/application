import { Trans, useTranslation } from "react-i18next";
import { MIN_AGE } from "@/renderer/main_window/constants/sign-up.constant";
import { legalUrl } from "@/renderer/main_window/utils/legal-links.util";
import styles from "@/renderer/main_window/widget/terms/terms.module.scss";
import { Locale } from "@/shared/interfaces/localization.interface";
import { CheckboxWidget } from "@/shared/widget";

interface TermsWidgetProps {
	text: "terms.accept" | "terms.accept-with-age";
	isAccepted: boolean;
	onChange: (isAccepted: boolean) => void;
}

export const TermsWidget = ({ text, isAccepted, onChange }: TermsWidgetProps) => {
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
		<div className={styles["terms"]}>
			<CheckboxWidget
				isChecked={isAccepted}
				onChange={onChange}
			>
				<Trans
					t={t}
					i18nKey={text}
					values={{ age: MIN_AGE }}
					components={{ terms: linkTo("terms"), privacy: linkTo("privacy") }}
				/>
			</CheckboxWidget>
		</div>
	);
}

TermsWidget.displayName = "TermsWidget";