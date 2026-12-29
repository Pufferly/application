import { useTranslation } from "react-i18next";
import { useRoleIcons } from "@/renderer/main_window/context/role-icons.context";
import { Role } from "@/renderer/main_window/interfaces/account.interface";
import styles from "@/renderer/main_window/widget/role-icon/role-icon.module.scss";
import { TooltipWidget } from "@/shared/widget";

interface RoleIconWidgetProps {
	role: Role | null;
	size?: number;
}

export const RoleIconWidget = ({ role, size = 16 }: RoleIconWidgetProps) => {
	const { t } = useTranslation();
	const icons = useRoleIcons();
	if (!icons && role && role !== "user") {
		return (
			<span
				className={styles["role-icon__skeleton"]}
				style={{ width: size, height: size }}
				aria-hidden
			/>
		);
	}
	const icon = role && icons?.[role];
	if (!icon) return null;
	const text = t(`roles.${role}`);

	return (
		<TooltipWidget text={text}>
			<img
				src={icon}
				width={size}
				height={size}
				alt={text}
				className={styles["role-icon"]}
			/>
		</TooltipWidget>
	);
}

RoleIconWidget.displayName = "RoleIconWidget";