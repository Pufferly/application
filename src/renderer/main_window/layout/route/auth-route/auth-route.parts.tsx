import { Trans, useTranslation } from "react-i18next";
import styles from "@/renderer/main_window/layout/route/auth-route/auth-route.module.scss";
import { mojangRulesUrl } from "@/renderer/main_window/utils/mojang-rules.util";
import { LanguageSelectWidget } from "@/renderer/main_window/widget/language-select/language-select.widget";
import { Locale } from "@/shared/interfaces/localization.interface";

const Footer = () => {
	const { t, i18n } = useTranslation();

	return (
		<footer className={styles["auth__footer"]}>
			<p className={styles["auth__rules"]}>
				<Trans
					t={t}
					i18nKey="auth.mojang-rules"
					components={{
						rules: (
							<a
								href={mojangRulesUrl(i18n.language as Locale)}
								target="_blank"
								rel="noreferrer"
							/>
						)
					}}
				/>
			</p>
			<LanguageSelectWidget />
		</footer>
	);
}

Footer.displayName = "AuthRoute.Footer";

export const AuthRoute = { Footer }