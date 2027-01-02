import { AnimatePresence } from "framer-motion";
import { FormEvent, useId } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { DeleteIcon, TickCircleIcon } from "@/assets/icons/iconly/bulk";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { useInstances } from "@/renderer/main_window/context/instances.context";
import { useGameLaunch } from "@/renderer/main_window/hooks/game-launch.use";
import { useInstanceDelete } from "@/renderer/main_window/hooks/instance-delete.use";
import { useInstanceForm } from "@/renderer/main_window/hooks/instance-form.use";
import { Instance } from "@/renderer/main_window/interfaces/instance.interface";
import styles from "@/renderer/main_window/routes/instance-configure/instance-configure.module.scss";
import { InstanceCardWidget } from "@/renderer/main_window/widget/instance-card/instance-card.widget";
import { InstanceForm } from "@/renderer/main_window/widget/instance-form/instance-form.parts";
import { PopupWidget } from "@/renderer/main_window/widget/popup/popup.widget";
import { ButtonWidget } from "@/shared/widget";

interface InstanceProps {
	instance: Instance;
}

const Header = ({ title, text }: { title: string; text: string }) => (
	<div className={styles["instance-configure__texts"]}>
		<h2 className={styles["instance-configure__caption"]}>{title}</h2>
		<p className={styles["instance-configure__text"]}>{text}</p>
	</div>
);

Header.displayName = "InstanceConfigure.Header";

interface FormProps extends InstanceProps {
	cover: string | null;
	onReset: () => void;
}

const Form = ({ instance, cover, onReset }: FormProps) => {
	const { t } = useTranslation();
	const { update } = useInstances();
	const form = useInstanceForm({ instance, cover }, update);
	const formId = useId();
	const { name, icon, loader, minecraftVersion } = form;

	const submit = (event: FormEvent) => {
		event.preventDefault();
		void form.save();
	}

	return (
		<InstanceForm.Body
			id={formId}
			form={form}
			onSubmit={submit}
		>
			<Header
				title={t("instance-configure.look.title")}
				text={t("instance-configure.look.text")}
			/>
			<div className={styles["instance-configure__look"]}>
				<div className={styles["instance-configure__preview"]}>
					<InstanceCardWidget
						name={name}
						icon={icon}
						loader={loader}
						minecraftVersion={minecraftVersion}
						cover={form.cover.image}
					/>
				</div>
				<div className={styles["instance-configure__fields"]}>
					<InstanceForm.Identity form={form} />
					<InstanceForm.Cover
						form={form}
						isPreviewHidden
					/>
				</div>
			</div>
			<div className={styles["instance-configure__divider"]} />
			<Header
				title={t("instance-configure.game.title")}
				text={t("instance-configure.game.text")}
			/>
			<InstanceForm.Loader form={form} />
			<InstanceForm.Versions form={form} />
			<InstanceForm.Message form={form} />
			<div className={styles["instance-configure__actions"]}>
				<p
					role="status"
					className={styles["instance-configure__status"]}
				>
					{form.isSaved && t("instance-configure.saved")}
				</p>
				<ButtonWidget
					text={t("instance-configure.reset")}
					variant="secondary"
					disabledReason={form.isSame ? t("instance-form.same") : undefined}
					onPress={onReset}
				/>
				<ButtonWidget
					text={t("instance-form.save")}
					variant="primary"
					type="submit"
					icon={TickCircleIcon}
					disabledReason={form.disabledReason}
					isLoading={form.isSaving}
				/>
			</div>
		</InstanceForm.Body>
	);
}

Form.displayName = "InstanceConfigure.Form";

interface DeletePopupProps extends InstanceProps {
	deleting: ReturnType<typeof useInstanceDelete>;
}

const DeletePopup = ({ instance: { name }, deleting: { isFailed, isDeleting, close, remove } }: DeletePopupProps) => {
	const { t } = useTranslation();

	return (
		<PopupWidget
			title={t("instance-configure.delete.title", { name })}
			text={t(isFailed ? "instance-configure.delete.failed" : "instance-configure.delete.warning")}
			actions={
				<>
					<ButtonWidget
						text={t("instance-configure.delete.cancel")}
						variant="secondary"
						onPress={close}
					/>
					<ButtonWidget
						text={t("instance-configure.delete.agree")}
						variant="danger"
						icon={DeleteIcon}
						isLoading={isDeleting}
						onPress={() => void remove()}
					/>
				</>
			}
			onClose={close}
		/>
	);
}

DeletePopup.displayName = "InstanceConfigure.DeletePopup";

const Delete = ({ instance }: InstanceProps) => {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const { remove } = useInstances();
	const { isIdle } = useGameLaunch(instance.id);
	const deleting = useInstanceDelete(instance.id, () => {
		void navigate(ROUTES.instances, { replace: true });
		remove(instance.id);
	});

	return (
		<div className={styles["instance-configure__delete"]}>
			<Header
				title={t("instance-configure.delete.heading")}
				text={t("instance-configure.delete.text")}
			/>
			<ButtonWidget
				text={t("instance-configure.delete.heading")}
				variant="danger"
				icon={DeleteIcon}
				disabledReason={isIdle ? undefined : t("instance-configure.delete.running")}
				onPress={deleting.ask}
			/>
			<AnimatePresence>
				{deleting.isAsking && (
					<DeletePopup
						instance={instance}
						deleting={deleting}
					/>
				)}
			</AnimatePresence>
		</div>
	);
}

Delete.displayName = "InstanceConfigure.Delete";

export const InstanceConfigure = { Header, Form, DeletePopup, Delete }