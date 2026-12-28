import { useTranslation } from "react-i18next";
import { useRoleIcons } from "@/renderer/main_window/context/role-icons.context";
import { Role } from "@/renderer/main_window/interfaces/account.interface";
import styles from "@/renderer/main_window/widget/role-icon/role-icon.module.scss";
import { TooltipWidget } from "@/shared/widget";

export const RoleIconWidget = ({ role }: { role: Role | null }) => {
	const { t } = useTranslation();
	const icons = useRoleIcons();
	const icon = role && icons[role];
	if (!icon) return null;
	const text = t(`roles.${role}`);

	return (
		<TooltipWidget text={text}>
			<img
				src={icon}
				width={16}
				height={16}
				alt={text}
				className={styles["role-icon"]}
			/>
		</TooltipWidget>
	);
}

RoleIconWidget.displayName = "RoleIconWidget";