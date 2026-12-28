import { FormEvent, useId, useRef } from "react";
import { useTranslation } from "react-i18next";
import { PlusIcon } from "@/assets/icons/iconly/bold";
import { useInstanceForm } from "@/renderer/main_window/hooks/instance-form.use";
import { Instance } from "@/renderer/main_window/interfaces/instance.interface";
import { InstanceForm } from "@/renderer/main_window/widget/instance-form/instance-form.parts";
import { PopupWidget } from "@/renderer/main_window/widget/popup/popup.widget";
import { ButtonWidget } from "@/shared/widget";

interface InstanceCreateLayoutProps {
	onCreated: (instance: Instance) => void;
	onClose: () => void;
}

export const InstanceCreateLayout = ({ onCreated, onClose }: InstanceCreateLayoutProps) => {
	const { t } = useTranslation();
	const form = useInstanceForm(undefined, onCreated);
	const nameRef = useRef<HTMLInputElement>(null);
	const formId = useId();

	const close = () => {
		if (!form.isSaving) onClose();
	}

	const submit = (event: FormEvent) => {
		event.preventDefault();
		void form.save();
	}

	return (
		<PopupWidget
			title={t("instance-form.title")}
			text={t("instance-form.text")}
			focusRef={nameRef}
			actions={
				<>
					<ButtonWidget
						text={t("instance-form.cancel")}
						variant="secondary"
						onPress={close}
					/>
					<ButtonWidget
						text={t("instance-form.create")}
						variant="primary"
						type="submit"
						form={formId}
						icon={PlusIcon}
						disabledReason={form.disabledReason}
						isLoading={form.isSaving}
					/>
				</>
			}
			onClose={close}
		>
			<InstanceForm.Body
				id={formId}
				form={form}
				onSubmit={submit}
			>
				<InstanceForm.Identity
					form={form}
					nameRef={nameRef}
				/>
				<InstanceForm.Cover form={form} />
				<InstanceForm.Loader form={form} />
				<InstanceForm.Versions form={form} />
				<InstanceForm.Message form={form} />
			</InstanceForm.Body>
		</PopupWidget>
	);
}

InstanceCreateLayout.displayName = "InstanceCreateLayout";