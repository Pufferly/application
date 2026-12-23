import clsx from "clsx";
import { useTranslation } from "react-i18next";
import styles from "@/renderer/main_window/widget/account-menu/account-menu.module.scss";
import { TooltipWidget } from "@/shared/widget";

const Letter = ({ name, size }: { name: string; size: "small" | "large" }) => (
	<span
		aria-hidden
		className={clsx(
			styles["account-menu__letter"],
			styles[`account-menu__letter--${size}`]
		)}
	>
		{name.replace(/^_+/, "").charAt(0).toUpperCase()}
	</span>
);

Letter.displayName = "AccountMenu.Letter";

const Player = ({ name, text }: { name: string; text: string }) => (
	<div className={styles["account-menu__player"]}>
		<Letter
			name={name}
			size="large"
		/>
		<div className={styles["account-menu__texts"]}>
			<strong className={styles["account-menu__name"]}>{name}</strong>
			<span className={styles["account-menu__text"]}>{text}</span>
		</div>
	</div>
);

Player.displayName = "AccountMenu.Player";

const Divider = () => (
	<div
		role="separator"
		className={styles["account-menu__divider"]}
	/>
);

Divider.displayName = "AccountMenu.Divider";

const Item = ({ text, onPress }: { text: string; onPress?: () => void }) => {
	const { t } = useTranslation();
	const item = (
		<button
			type="button"
			role="menuitem"
			tabIndex={-1}
			aria-disabled={!onPress}
			className={styles["account-menu__item"]}
			onClick={onPress}
		>
			{text}
		</button>
	);

	if (onPress) return item;

	return (
		<TooltipWidget
			text={t("auth.soon")}
			isWide
		>
			{item}
		</TooltipWidget>
	);
}

Item.displayName = "AccountMenu.Item";

export const AccountMenu = { Letter, Player, Divider, Item }