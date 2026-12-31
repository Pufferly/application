import clsx from "clsx";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { accountApi } from "@/api/account.api";
import { panelApi } from "@/api/panel.api";
import { ArrowDown2Icon } from "@/assets/icons/iconly/bold";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { useAccountMenu } from "@/renderer/main_window/hooks/account-menu.use";
import { useSkinWait } from "@/renderer/main_window/hooks/skin-wait.use";
import { PlayerProps } from "@/renderer/main_window/interfaces/account.interface";
import { isInTeam, mainNameOf, providerOf } from "@/renderer/main_window/utils/profile.util";
import styles from "@/renderer/main_window/widget/account-menu/account-menu.module.scss";
import { AccountMenu } from "@/renderer/main_window/widget/account-menu/account-menu.parts";
import { HolidayCapWidget } from "@/renderer/main_window/widget/holiday-cap/holiday-cap.widget";

export const AccountMenuWidget = ({ profile, skin }: PlayerProps) => {
	const { t } = useTranslation();
	const { ref, controlRef, isOpen, toggle, onKeyDown } = useAccountMenu();
	const navigate = useNavigate();
	const menuId = useId();
	const isWaiting = useSkinWait(skin);
	const name = mainNameOf(profile);
	const provider = providerOf(profile);

	const openAccount = () => {
		toggle();
		void navigate(ROUTES.account);
	}

	const openPanel = () => {
		toggle();
		void panelApi.open();
	}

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
					isWaiting={isWaiting}
					provider={provider}
					role={profile.role}
				/>
				<AccountMenu.Divider />
				<AccountMenu.Item
					text={t("account-menu.account")}
					onPress={openAccount}
				/>
				{isInTeam(profile) && (
					<AccountMenu.Item
						text={t("account-menu.panel")}
						isExternal
						onPress={openPanel}
					/>
				)}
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
					isWaiting={isWaiting}
				/>
				<AccountMenu.Name
					name={name}
					provider={provider}
					role={profile.role}
				/>
				<ArrowDown2Icon
					size={18}
					className={clsx(
						styles["account-menu__arrow"],
						{
							[styles["account-menu__arrow--open"]]: isOpen
						}
					)}
				/>
				<HolidayCapWidget place="player" />
			</button>
		</div>
	);
}

AccountMenuWidget.displayName = "AccountMenuWidget";