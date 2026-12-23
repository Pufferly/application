import clsx from "clsx";
import { useTranslation } from "react-i18next";
import { DiscordIcon, TelegramIcon } from "@/assets/icons/brand";
import { SOCIAL_LINKS } from "@/renderer/main_window/constants/social-links.constant";
import { useLive } from "@/renderer/main_window/context/live.context";
import styles from "@/renderer/main_window/routes/home/home.module.scss";
import { TooltipWidget, WholePixelText } from "@/shared/widget";

const SOCIALS = {
	discord: { title: "Discord", icon: DiscordIcon },
	telegram: { title: "Telegram", icon: TelegramIcon }
} as const;

const Social = ({ name }: { name: keyof typeof SOCIALS }) => {
	const { t } = useTranslation();
	const { status } = useLive();
	const { title, icon: Icon } = SOCIALS[name];
	const link = SOCIAL_LINKS[name];
	const offlineReason = status === "no-connection" ? t("home.no-connection") : undefined;
	const disabledReason = link ? offlineReason : t("auth.soon");
	const className = clsx(
		styles["home__social"],
		styles[`home__social--${name}`]
	);
	const label = (
		<>
			<Icon size={18} />
			<WholePixelText>{title}</WholePixelText>
		</>
	);

	if (!link || disabledReason !== undefined) {
		return (
			<TooltipWidget text={disabledReason ?? t("auth.soon")}>
				<button
					type="button"
					aria-disabled
					className={className}
				>
					{label}
				</button>
			</TooltipWidget>
		);
	}

	return (
		<a
			href={link}
			target="_blank"
			rel="noreferrer"
			className={className}
		>
			{label}
		</a>
	);
}

Social.displayName = "Home.Social";

const Contacts = () => {
	const { t } = useTranslation();

	return (
		<section className={styles["home__contacts"]}>
			<div className={styles["home__contacts-text"]}>
				<h2 className={styles["home__contacts-title"]}>{t("home.contacts.title")}</h2>
				<p className={styles["home__contacts-hint"]}>{t("home.contacts.text")}</p>
			</div>
			<Social name="discord" />
			<Social name="telegram" />
		</section>
	);
}

Contacts.displayName = "Home.Contacts";

export const Home = { Social, Contacts }