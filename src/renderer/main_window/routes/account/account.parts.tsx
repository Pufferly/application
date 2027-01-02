import { AnimatePresence } from "framer-motion";
import { FormEvent, useId } from "react";
import { useTranslation } from "react-i18next";
import { accountApi } from "@/api/account.api";
import { DeleteIcon } from "@/assets/icons/iconly/bulk";
import { useAccountDelete } from "@/renderer/main_window/hooks/account-delete.use";
import { useOfflineReason } from "@/renderer/main_window/hooks/offline-reason.use";
import { useRequest } from "@/renderer/main_window/hooks/request.use";
import { useSkinWait } from "@/renderer/main_window/hooks/skin-wait.use";
import { PlayerProps, Profile } from "@/renderer/main_window/interfaces/account.interface";
import styles from "@/renderer/main_window/routes/account/account.module.scss";
import { apiErrorText } from "@/renderer/main_window/utils/api-error.util";
import { hiddenEmail } from "@/renderer/main_window/utils/email.util";
import { longDate } from "@/renderer/main_window/utils/long-date.util";
import { isInTeam, mainNameOf, providerOf } from "@/renderer/main_window/utils/profile.util";
import { AccountMenu } from "@/renderer/main_window/widget/account-menu/account-menu.parts";
import { NoticeWidget } from "@/renderer/main_window/widget/notice/notice.widget";
import { PasswordFieldWidget } from "@/renderer/main_window/widget/password-field/password-field.widget";
import { PopupWidget } from "@/renderer/main_window/widget/popup/popup.widget";
import { ButtonWidget, InputFloatingWidget } from "@/shared/widget";

const Player = ({ profile, skin }: PlayerProps) => {
	const { t, i18n } = useTranslation();
	const isWaiting = useSkinWait(skin);
	const { value: details } = useRequest(profile.id, accountApi.getDetails);
	const date = details && longDate(i18n.language, details.createdAt);
	const email = details?.email && hiddenEmail(details.email);

	return (
		<div className={styles["account__player"]}>
			<AccountMenu.Head
				name={mainNameOf(profile)}
				skin={skin}
				size="large"
				isWaiting={isWaiting}
			/>
			<div className={styles["account__texts"]}>
				<AccountMenu.Name
					name={mainNameOf(profile)}
					provider={providerOf(profile)}
					role={profile.role}
				/>
				<p className={styles["account__details"]}>
					{date && t(email ? "account.email-since" : "account.since", { email, date })}
				</p>
			</div>
		</div>
	);
}

Player.displayName = "Account.Player";

const List = ({ kind }: { kind: "gone" | "stays" }) => {
	const { t } = useTranslation();
	const items = t(`account.delete.${kind}-items`, { returnObjects: true }) as string[];

	return (
		<div className={styles["account__list"]}>
			<h3 className={styles["account__list-title"]}>{t(`account.delete.${kind}`)}</h3>
			<ul className={styles["account__items"]}>
				{items.map(item => <li key={item}>{item}</li>)}
			</ul>
		</div>
	);
}

List.displayName = "Account.List";

interface DeletePopupProps {
	profile: Profile;
	deleting: ReturnType<typeof useAccountDelete>;
}

const DeletePopup = ({ profile, deleting }: DeletePopupProps) => {
	const { t, i18n } = useTranslation();
	const formId = useId();
	const { proof, proofError, error, isLoading, close, changeProof, remove } = deleting;
	const name = mainNameOf(profile);
	const isPassword = providerOf(profile) === "pufferly";
	const isReady = isPassword ? proof !== "" : proof.trim().toLowerCase() === name.toLowerCase();
	const Field = isPassword ? PasswordFieldWidget : InputFloatingWidget;

	const submit = (event: FormEvent) => {
		event.preventDefault();
		if (isReady) remove();
	}

	return (
		<PopupWidget
			title={t("account.delete.title", { name })}
			text={t("account.delete.warning")}
			actions={
				<>
					<ButtonWidget
						text={t("account.delete.cancel")}
						variant="secondary"
						onPress={close}
					/>
					<ButtonWidget
						text={t("account.delete.agree")}
						variant="danger"
						type="submit"
						form={formId}
						icon={DeleteIcon}
						disabledReason={isReady ? undefined : t(`account.delete.no-${isPassword ? "password" : "name"}`)}
						isLoading={isLoading}
					/>
				</>
			}
			onClose={close}
		>
			<div className={styles["account__lists"]}>
				<List kind="gone" />
				<List kind="stays" />
			</div>
			<NoticeWidget
				text={error && apiErrorText(t, i18n.language, error)}
				kind="error"
			/>
			<form
				id={formId}
				noValidate
				onSubmit={submit}
			>
				<Field
					label={t(`account.delete.${isPassword ? "password" : "name"}`, { name })}
					name="proof"
					value={proof}
					maxLength={128}
					error={proofError && t(`account.delete.${proofError}`)}
					isAutoFocused
					onChange={changeProof}
				/>
			</form>
		</PopupWidget>
	);
}

DeletePopup.displayName = "Account.DeletePopup";

const Delete = ({ profile }: { profile: Profile }) => {
	const { t } = useTranslation();
	const offlineReason = useOfflineReason();
	const deleting = useAccountDelete();

	return (
		<div className={styles["account__delete"]}>
			<div className={styles["account__texts"]}>
				<h2 className={styles["account__caption"]}>{t("account.delete.heading")}</h2>
				<p className={styles["account__details"]}>{t("account.delete.text")}</p>
			</div>
			<ButtonWidget
				text={t("account.delete.heading")}
				variant="danger"
				icon={DeleteIcon}
				disabledReason={isInTeam(profile) ? t("account.delete.team") : offlineReason}
				onPress={deleting.ask}
			/>
			<AnimatePresence>
				{deleting.isAsking && (
					<DeletePopup
						profile={profile}
						deleting={deleting}
					/>
				)}
			</AnimatePresence>
		</div>
	);
}

Delete.displayName = "Account.Delete";

export const Account = { Player, List, DeletePopup, Delete }