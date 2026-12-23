import { useTranslation } from "react-i18next";
import styles from "@/renderer/main_window/routes/auth/sign-in/sign-in.module.scss";
import { TooltipWidget, WholePixelText } from "@/shared/widget";

const SoonLink = ({ text, isUnderlined = false }: { text: string; isUnderlined?: boolean }) => {
	const { t } = useTranslation();

	return (
		<TooltipWidget text={t("auth.soon")}>
			<button
				type="button"
				aria-disabled
				className={styles[isUnderlined ? "sign-in__link--underlined" : "sign-in__link"]}
			>
				<WholePixelText>{text}</WholePixelText>
			</button>
		</TooltipWidget>
	);
}

SoonLink.displayName = "SignIn.SoonLink";

const SignUpOffer = () => {
	const { t } = useTranslation();

	return (
		<div className={styles["sign-in__offer"]}>
			<span>{t("sign-in.no-account")}</span>
			<SoonLink
				text={t("sign-in.sign-up")}
				isUnderlined
			/>
		</div>
	);
}

SignUpOffer.displayName = "SignIn.SignUpOffer";

export const SignIn = { SoonLink, SignUpOffer }