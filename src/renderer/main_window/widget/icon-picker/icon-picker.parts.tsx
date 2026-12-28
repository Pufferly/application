import clsx from "clsx";
import { useTranslation } from "react-i18next";
import { CELL_SIZE, COLUMNS, GRID_HEIGHT, STEP } from "@/renderer/main_window/constants/icon-picker.constant";
import { useIconPicker } from "@/renderer/main_window/hooks/icon-picker.use";
import styles from "@/renderer/main_window/widget/icon-picker/icon-picker.module.scss";
import { InstanceIconWidget } from "@/renderer/main_window/widget/instance-icon/instance-icon.widget";
import { LoaderSpinnerWidget, TooltipWidget } from "@/shared/widget";

type Picker = ReturnType<typeof useIconPicker>;

const Grid = ({ icon, picker }: { icon: string; picker: Picker }) => {
	const { gridRef, shown, activeIndex, height, select, setActiveIndex, setScrollTop, onKeyDown } = picker;

	return (
		<div
			ref={gridRef}
			className={styles["icon-picker__grid"]}
			style={{ height: GRID_HEIGHT }}
			onScroll={event => setScrollTop(event.currentTarget.scrollTop)}
			onKeyDown={onKeyDown}
		>
			<div
				className={styles["icon-picker__cells"]}
				style={{ height }}
			>
				{shown.map(({ id, name, index }) => (
					<div
						key={id}
						className={styles["icon-picker__place"]}
						style={{ left: index % COLUMNS * STEP, top: Math.floor(index / COLUMNS) * STEP }}
					>
						<TooltipWidget text={name}>
							<button
								type="button"
								data-index={index}
								tabIndex={index === activeIndex ? 0 : -1}
								aria-label={name}
								aria-pressed={id === icon}
								className={clsx(
									styles["icon-picker__cell"],
									{
										[styles["icon-picker__cell--selected"]]: id === icon
									}
								)}
								onFocus={() => setActiveIndex(index)}
								onClick={() => select(id)}
							>
								<InstanceIconWidget
									item={id}
									size={CELL_SIZE}
								/>
							</button>
						</TooltipWidget>
					</div>
				))}
			</div>
		</div>
	);
}

Grid.displayName = "IconPicker.Grid";

const Message = ({ items: { isLoading, isFailed, retry } }: { items: Picker["items"] }) => {
	const { t } = useTranslation();
	const text = isFailed ? "failed" : "nothing";

	return (
		<div
			role="status"
			className={styles["icon-picker__message"]}
			style={{ height: GRID_HEIGHT }}
		>
			{isLoading && (
				<LoaderSpinnerWidget
					size={24}
					width={2}
				/>
			)}
			{t(`icon-picker.${isLoading ? "loading" : text}`)}
			{isFailed && (
				<button
					type="button"
					className={styles["icon-picker__retry"]}
					onClick={retry}
				>
					{t("instance-create.retry")}
				</button>
			)}
		</div>
	);
}

Message.displayName = "IconPicker.Message";

export const IconPicker = { Grid, Message }