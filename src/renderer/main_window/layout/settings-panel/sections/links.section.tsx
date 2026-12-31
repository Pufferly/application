import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import styles from "@/renderer/main_window/layout/settings-panel/settings-panel.module.scss";
import { Locale } from "@/shared/interfaces/localization.interface";
import { legalUrl } from "@/shared/utils/site-links.util";

const DOCUMENTS = ["terms", "privacy"] as const;

export const LinksSection = ({ onClose }: { onClose: () => void }) => {
	const { t, i18n } = useTranslation();

	return (
		<nav
			aria-label={t("settings.links.label")}
			className={styles["settings-panel__links"]}
		>
			<Link
				to={ROUTES.news}
				className={styles["settings-panel__link"]}
				onClick={onClose}
			>
				{t("update.news")}
			</Link>
			{DOCUMENTS.map(document => (
				<a
					key={document}
					href={legalUrl(i18n.language as Locale, document)}
					target="_blank"
					rel="noreferrer"
					className={styles["settings-panel__link"]}
				>
					{t(`settings.links.${document}`)}
				</a>
			))}
		</nav>
	);
}

LinksSection.displayName = "LinksSection";