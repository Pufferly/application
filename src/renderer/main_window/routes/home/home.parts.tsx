import clsx from "clsx";
import { useTranslation } from "react-i18next";
import { DiscordIcon, TelegramIcon, YoutubeIcon } from "@/assets/icons/brand";
import { useLive } from "@/renderer/main_window/context/live.context";
import { useLinks } from "@/renderer/main_window/hooks/links.use";
import { LinkName } from "@/renderer/main_window/interfaces/links.interface";
import styles from "@/renderer/main_window/routes/home/home.module.scss";
import { HolidayCapWidget } from "@/renderer/main_window/widget/holiday-cap/holiday-cap.widget";
import { TooltipWidget, WholePixelText } from "@/shared/widget";

const SOCIALS = {
	discord: { title: "Discord", icon: DiscordIcon },
	telegram: { title: "Telegram", icon: TelegramIcon },
	youtube: { title: "YouTube", icon: YoutubeIcon }
} as const;

const Social = ({ name, link }: { name: LinkName; link: string | null }) => {
	const { t } = useTranslation();
	const { status } = useLive();
	const { title, icon: Icon } = SOCIALS[name];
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
	const links = useLinks();

	return (
		<section className={styles["home__contacts"]}>
			<div className={styles["home__contacts-text"]}>
				<h2 className={styles["home__contacts-title"]}>{t("home.contacts.title")}</h2>
				<p className={styles["home__contacts-hint"]}>{t("home.contacts.text")}</p>
			</div>
			<Social
				name="discord"
				link={links?.discord ?? null}
			/>
			<Social
				name="telegram"
				link={links?.telegram ?? null}
			/>
			{links?.youtube && (
				<Social
					name="youtube"
					link={links.youtube}
				/>
			)}
			<HolidayCapWidget place="contacts" />
		</section>
	);
}

Contacts.displayName = "Home.Contacts";

export const Home = { Social, Contacts }