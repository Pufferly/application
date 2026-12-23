import clsx from "clsx";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { accountApi } from "@/api/account.api";
import { ArrowDown2Icon } from "@/assets/icons/iconly/bold";
import { useAccountMenu } from "@/renderer/main_window/hooks/account-menu.use";
import { PlayerProps } from "@/renderer/main_window/interfaces/account.interface";
import { mainNameOf } from "@/renderer/main_window/utils/profile.util";
import styles from "@/renderer/main_window/widget/account-menu/account-menu.module.scss";
import { AccountMenu } from "@/renderer/main_window/widget/account-menu/account-menu.parts";

export const AccountMenuWidget = ({ profile, skin }: PlayerProps) => {
	const { t } = useTranslation();
	const { ref, controlRef, isOpen, toggle, onKeyDown } = useAccountMenu();
	const menuId = useId();
	const name = mainNameOf(profile);
	const provider = profile.minecraftName ? "microsoft" : "pufferly";

	return (
		<div
			ref={ref}
			className={styles["account-menu"]}
			onKeyDown={onKeyDown}
		>
			<div
				id={menuId}
				role="menu"
				aria-label={t("account-menu.label")}
				className={clsx(
					styles["account-menu__menu"],
					{
						[styles["account-menu__menu--open"]]: isOpen
					}
				)}
			>
				<AccountMenu.Player
					name={name}
					skin={skin}
					text={t(`auth-start.${provider}.title`)}
				/>
				<AccountMenu.Divider />
				<AccountMenu.Item text={t("account-menu.account")} />
				<AccountMenu.Divider />
				<AccountMenu.Item
					text={t("account-menu.sign-out")}
					onPress={() => void accountApi.signOut()}
				/>
			</div>
			<button
				ref={controlRef}
				type="button"
				aria-haspopup="menu"
				aria-expanded={isOpen}
				aria-controls={menuId}
				className={clsx(
					styles["account-menu__control"],
					{
						[styles["account-menu__control--open"]]: isOpen
					}
				)}
				onClick={toggle}
			>
				<AccountMenu.Head
					name={name}
					skin={skin}
					size="small"
				/>
				<span className={styles["account-menu__name"]}>{name}</span>
				<ArrowDown2Icon
					size={18}
					className={clsx(
						styles["account-menu__arrow"],
						{
							[styles["account-menu__arrow--open"]]: isOpen
						}
					)}
				/>
			</button>
		</div>
	);
}

AccountMenuWidget.displayName = "AccountMenuWidget";