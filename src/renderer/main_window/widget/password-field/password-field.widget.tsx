import { useTranslation } from "react-i18next";
import { HideIcon, ShowIcon } from "@/assets/icons/iconly/bold";
import { usePasswordToggle } from "@/renderer/main_window/hooks/password-toggle.use";
import styles from "@/renderer/main_window/widget/password-field/password-field.module.scss";
import { InputFloatingWidget, TooltipWidget } from "@/shared/widget";
import { InputFloatingWidgetProps } from "@/shared/widget/base-widget/input-floating/input-floating.widget";

type PasswordFieldWidgetProps = Omit<InputFloatingWidgetProps, "ref" | "type" | "action">;

export const PasswordFieldWidget = (props: PasswordFieldWidgetProps) => {
	const { t } = useTranslation();
	const { ref, isShown, toggle } = usePasswordToggle();
	const toggleText = t(`password-field.${isShown ? "hide" : "show"}`);
	const Icon = isShown ? ShowIcon : HideIcon;

	return (
		<InputFloatingWidget
			{...props}
			ref={ref}
			type={isShown ? "text" : "password"}
			action={
				<TooltipWidget text={toggleText}>
					<button
						type="button"
						aria-label={toggleText}
						className={styles["password-field__toggle"]}
						onMouseDown={event => event.preventDefault()}
						onClick={toggle}
					>
						<Icon size={22} />
					</button>
				</TooltipWidget>
			}
		/>
	);
}

PasswordFieldWidget.displayName = "PasswordFieldWidget";