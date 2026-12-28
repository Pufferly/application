import clsx from "clsx";
import { useTranslation } from "react-i18next";
import { MojangIcon } from "@/assets/icons/brand";
import { ArrowUpRightIcon } from "@/assets/icons/custom";
import { Role } from "@/renderer/main_window/interfaces/account.interface";
import styles from "@/renderer/main_window/widget/account-menu/account-menu.module.scss";
import { HolidayMarkWidget } from "@/renderer/main_window/widget/holiday-logo/holiday-logo.widget";
import { PlayerHeadWidget } from "@/renderer/main_window/widget/player-head/player-head.widget";
import { RoleIconWidget } from "@/renderer/main_window/widget/role-icon/role-icon.widget";
import { TooltipWidget } from "@/shared/widget";

interface HeadProps {
	name: string;
	skin: string | null;
	size: "small" | "medium";
}

const Head = ({ name, skin, size }: HeadProps) => skin ? (
	<PlayerHeadWidget
		skinUrl={skin}
		size={size}
	/>
) : (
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

Head.displayName = "AccountMenu.Head";

type Provider = "microsoft" | "pufferly";

interface NameProps {
	name: string;
	provider: Provider;
	role: Role | null;
}

const Name = ({ name, provider, role }: NameProps) => {
	const { t } = useTranslation();

	return (
		<span className={styles["account-menu__title"]}>
			<strong className={styles["account-menu__name"]}>{name}</strong>
			<RoleIconWidget role={role} />
			<TooltipWidget text={t(`auth-start.${provider}.title`)}>
				{provider === "microsoft" ? <MojangIcon size={16} /> : <HolidayMarkWidget size={16} />}
			</TooltipWidget>
		</span>
	);
}

Name.displayName = "AccountMenu.Name";

interface PlayerProps extends NameProps {
	skin: string | null;
}

const Player = ({ name, skin, provider, role }: PlayerProps) => {
	const { t } = useTranslation();

	return (
		<div className={styles["account-menu__player"]}>
			<Head
				name={name}
				skin={skin}
				size="medium"
			/>
			<div className={styles["account-menu__texts"]}>
				<Name
					name={name}
					provider={provider}
					role={role}
				/>
				<span className={styles["account-menu__text"]}>{t(`auth-start.${provider}.title`)}</span>
			</div>
		</div>
	);
}

Player.displayName = "AccountMenu.Player";

const Divider = () => (
	<div
		role="separator"
		className={styles["account-menu__divider"]}
	/>
);

Divider.displayName = "AccountMenu.Divider";

const EXTERNAL_ICON_SIZE = 16;

interface ItemProps {
	text: string;
	isExternal?: boolean;
	onPress?: () => void;
}

const Item = ({ text, isExternal = false, onPress }: ItemProps) => {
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
			<span className={styles["account-menu__item-text"]}>{text}</span>
			{isExternal && <ArrowUpRightIcon size={EXTERNAL_ICON_SIZE} />}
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

export const AccountMenu = { Head, Name, Player, Divider, Item }