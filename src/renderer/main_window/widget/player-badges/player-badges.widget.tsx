import { useTranslation } from "react-i18next";
import { MojangIcon } from "@/assets/icons/brand";
import { Provider, Role } from "@/renderer/main_window/interfaces/account.interface";
import { HolidayMarkWidget } from "@/renderer/main_window/widget/holiday-logo/holiday-logo.widget";
import { RoleIconWidget } from "@/renderer/main_window/widget/role-icon/role-icon.widget";
import { TooltipWidget } from "@/shared/widget";

const SMALL_SIZE = 16;

interface PlayerBadgesWidgetProps {
	provider: Provider;
	role: Role | null;
	size?: number;
}

export const PlayerBadgesWidget = ({ provider, role, size = SMALL_SIZE }: PlayerBadgesWidgetProps) => {
	const { t } = useTranslation();

	return (
		<>
			<RoleIconWidget
				role={role}
				size={size}
			/>
			<TooltipWidget text={t(`auth-start.${provider}.title`)}>
				{provider === "microsoft" ? <MojangIcon size={size} /> : <HolidayMarkWidget size={size} />}
			</TooltipWidget>
		</>
	);
}

PlayerBadgesWidget.displayName = "PlayerBadgesWidget";