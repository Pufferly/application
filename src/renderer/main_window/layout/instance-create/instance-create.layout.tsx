import { FormEvent, useId, useRef } from "react";
import { useTranslation } from "react-i18next";
import { PlusIcon } from "@/assets/icons/iconly/bold";
import { LONGEST_INSTANCE_NAME } from "@/renderer/main_window/constants/instance.constant";
import { useInstanceCreate } from "@/renderer/main_window/hooks/instance-create.use";
import { Instance } from "@/renderer/main_window/interfaces/instance.interface";
import styles from "@/renderer/main_window/layout/instance-create/instance-create.module.scss";
import { InstanceCreate } from "@/renderer/main_window/layout/instance-create/instance-create.parts";
import { IconPickerWidget } from "@/renderer/main_window/widget/icon-picker/icon-picker.widget";
import { NoticeWidget } from "@/renderer/main_window/widget/notice/notice.widget";
import { PopupWidget } from "@/renderer/main_window/widget/popup/popup.widget";
import { ButtonWidget, InputFloatingWidget } from "@/shared/widget";

interface InstanceCreateLayoutProps {
	onCreated: (instance: Instance) => void;
	onClose: () => void;
}

export const InstanceCreateLayout = ({ onCreated, onClose }: InstanceCreateLayoutProps) => {
	const { t } = useTranslation();
	const form = useInstanceCreate(onCreated);
	const nameRef = useRef<HTMLInputElement>(null);
	const formId = useId();

	const close = () => {
		if (!form.isCreating) onClose();
	}

	const submit = (event: FormEvent) => {
		event.preventDefault();
		void form.create();
	}

	return (
		<PopupWidget
			title={t("instance-create.title")}
			text={t("instance-create.text")}
			focusRef={nameRef}
			actions={
				<>
					<ButtonWidget
						text={t("instance-create.cancel")}
						variant="secondary"
						borderRadius="12px"
						onPress={close}
					/>
					<ButtonWidget
						text={t("instance-create.create")}
						variant="primary"
						type="submit"
						form={formId}
						icon={PlusIcon}
						borderRadius="12px"
						disabledReason={form.disabledReason}
						isLoading={form.isCreating}
					/>
				</>
			}
			onClose={close}
		>
			<form
				id={formId}
				inert={form.isCreating}
				className={styles["instance-create"]}
				onSubmit={submit}
			>
				<div className={styles["instance-create__identity"]}>
					<IconPickerWidget
						icon={form.icon}
						onSelect={form.setIcon}
					/>
					<div className={styles["instance-create__name"]}>
						<InputFloatingWidget
							ref={nameRef}
							label={t("instance-create.name")}
							name="name"
							value={form.name}
							maxLength={LONGEST_INSTANCE_NAME}
							onChange={form.setName}
						/>
					</div>
				</div>
				<InstanceCreate.Cover form={form} />
				<InstanceCreate.Loader form={form} />
				<InstanceCreate.Versions form={form} />
				<div className={styles["instance-create__notice"]}>
					<NoticeWidget {...form.notice} />
				</div>
			</form>
		</PopupWidget>
	);
}

InstanceCreateLayout.displayName = "InstanceCreateLayout";