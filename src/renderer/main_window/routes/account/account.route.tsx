import { useTranslation } from "react-i18next";
import { useAccount } from "@/renderer/main_window/context/account.context";
import styles from "@/renderer/main_window/routes/account/account.module.scss";
import { Account } from "@/renderer/main_window/routes/account/account.parts";
import { WholePixelText } from "@/shared/widget";

export const AccountRoute = () => {
	const { t } = useTranslation();
	const { profile, skin } = useAccount();
	if (!profile) return null;

	return (
		<section className={styles["account"]}>
			<header className={styles["account__header"]}>
				<h1 className={styles["account__title"]}>
					<WholePixelText>{t("account.sections.profile")}</WholePixelText>
				</h1>
			</header>
			<Account.Player
				profile={profile}
				skin={skin}
			/>
			<Account.Delete profile={profile} />
		</section>
	);
}

AccountRoute.displayName = "AccountRoute";