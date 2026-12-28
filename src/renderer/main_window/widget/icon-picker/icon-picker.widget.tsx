import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { menuAnimated } from "@/renderer/main_window/animated/menu.animated";
import { useIconPicker } from "@/renderer/main_window/hooks/icon-picker.use";
import { IconPicker } from "@/renderer/main_window/widget/icon-picker/icon-picker.parts";
import styles from "@/renderer/main_window/widget/icon-picker/icon-picker.module.scss";
import { InstanceIconWidget } from "@/renderer/main_window/widget/instance-icon/instance-icon.widget";
import { InputSearchWidget, TooltipWidget } from "@/shared/widget";

interface IconPickerWidgetProps {
	icon: string;
	onSelect: (icon: string) => void;
}

export const IconPickerWidget = ({ icon, onSelect }: IconPickerWidgetProps) => {
	const { t } = useTranslation();
	const picker = useIconPicker(onSelect);
	const { ref, triggerRef, isOpen, isUp, place, query, items, found, close, toggle, search } = picker;

	return (
		<div
			ref={ref}
			className={styles["icon-picker"]}
			onBlur={({ currentTarget, relatedTarget }) => {
				if (relatedTarget && !currentTarget.contains(relatedTarget)) close();
			}}
		>
			<TooltipWidget text={t("icon-picker.label")}>
				<button
					ref={triggerRef}
					type="button"
					aria-label={t("icon-picker.label")}
					aria-haspopup="dialog"
					aria-expanded={isOpen}
					className={clsx(
						styles["icon-picker__trigger"],
						{
							[styles["icon-picker__trigger--open"]]: isOpen
						}
					)}
					onClick={toggle}
				>
					<InstanceIconWidget
						item={icon}
						size={32}
					/>
				</button>
			</TooltipWidget>
			<AnimatePresence>
				{isOpen && (
					<motion.div
						role="dialog"
						tabIndex={-1}
						aria-label={t("icon-picker.label")}
						variants={menuAnimated}
						initial="initial"
						animate="animate"
						exit="exit"
						className={clsx(
							styles["icon-picker__menu"],
							{
								[styles["icon-picker__menu--up"]]: isUp
							}
						)}
						style={place}
					>
						<InputSearchWidget
							value={query}
							label={t("icon-picker.search")}
							clearLabel={t("icon-picker.clear")}
							isAutoFocused
							onChange={search}
						/>
						{found.length > 0 ? (
							<IconPicker.Grid
								icon={icon}
								picker={picker}
							/>
						) : (
							<IconPicker.Message items={items} />
						)}
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
}

IconPickerWidget.displayName = "IconPickerWidget";