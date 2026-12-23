import { DangerIcon } from "@/assets/icons/iconly/bold";
import styles from "@/shared/widget/base-widget/field-error/field-error.module.scss";
import { useDelayedError } from "@/shared/hooks/base-widget/field-error.use";

export const FieldErrorWidget = ({ id, text }: { id: string; text: string | null }) => {
	const shown = useDelayedError(text);

	return (
		<div
			id={id}
			role="status"
		>
			{shown && (
				<p className={styles["field-error"]}>
					<DangerIcon
						size={16}
						className={styles["field-error__icon"]}
					/>
					{shown}
				</p>
			)}
		</div>
	);
}

FieldErrorWidget.displayName = "FieldErrorWidget";