import { FormEvent, useId, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { DownloadIcon } from "@/assets/icons/iconly/bulk";
import { LONGEST_INSTANCE_NAME } from "@/renderer/main_window/constants/instance.constant";
import { usePackInstallForm } from "@/renderer/main_window/hooks/pack-install-form.use";
import { PackDetails, PackVersion } from "@/renderer/main_window/interfaces/catalog.interface";
import styles from "@/renderer/main_window/layout/pack-install/pack-install.module.scss";
import { gameOf } from "@/renderer/main_window/utils/pack-version.util";
import { NoticeWidget } from "@/renderer/main_window/widget/notice/notice.widget";
import { PopupWidget } from "@/renderer/main_window/widget/popup/popup.widget";
import { ButtonWidget, InputFloatingWidget, SelectWidget } from "@/shared/widget";

interface PackInstallLayoutProps {
	pack: PackDetails;
	versions: PackVersion[];
	versionId: string;
	onClose: () => void;
}

export const PackInstallLayout = ({ pack, versions, versionId, onClose }: PackInstallLayoutProps) => {
	const { t } = useTranslation();
	const form = usePackInstallForm(pack, versionId, onClose);
	const nameRef = useRef<HTMLInputElement>(null);
	const formId = useId();
	const texts = useMemo(() => new Map(versions.map(version => [version.id, `${version.number} · ${gameOf(version)}`])), [versions]);
	const ids = useMemo(() => versions.map(({ id }) => id), [versions]);

	const close = () => {
		if (!form.isStarting) onClose();
	}

	const submit = (event: FormEvent) => {
		event.preventDefault();
		void form.start();
	}

	return (
		<PopupWidget
			title={t("pack.window.title")}
			text={t("pack.window.text")}
			focusRef={nameRef}
			actions={
				<>
					<ButtonWidget
						text={t("pack.window.cancel")}
						variant="secondary"
						onPress={close}
					/>
					<ButtonWidget
						text={t("pack.install")}
						variant="primary"
						type="submit"
						form={formId}
						icon={DownloadIcon}
						disabledReason={form.name.trim() ? undefined : t("pack.window.no-name")}
						isLoading={form.isStarting}
					/>
				</>
			}
			onClose={close}
		>
			<form
				id={formId}
				inert={form.isStarting}
				className={styles["pack-install"]}
				onSubmit={submit}
			>
				<InputFloatingWidget
					ref={nameRef}
					label={t("pack.window.name")}
					name="name"
					value={form.name}
					maxLength={LONGEST_INSTANCE_NAME}
					onChange={form.setName}
				/>
				<SelectWidget
					label={t("pack.window.version")}
					options={ids}
					value={form.versionId}
					textOf={id => texts.get(id) ?? id}
					onChange={form.setVersionId}
				/>
				<NoticeWidget
					kind="error"
					text={form.isFailed ? t("pack.window.failed") : null}
				/>
			</form>
		</PopupWidget>
	);
}

PackInstallLayout.displayName = "PackInstallLayout";