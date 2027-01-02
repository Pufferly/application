import { useTranslation } from "react-i18next";
import { microsoftApi } from "@/api/microsoft.api";
import { ArrowUpRightIcon } from "@/assets/icons/custom";
import styles from "@/renderer/main_window/routes/auth/microsoft/microsoft.module.scss";
import { useCopyText } from "@/shared/hooks/copy-text.use";
import { ButtonWidget, LoaderSpinnerWidget } from "@/shared/widget";

const Waiting = ({ text }: { text: string }) => (
	<div className={styles["microsoft__waiting"]}>
		<LoaderSpinnerWidget
			size={32}
			width={3}
		/>
		<p className={styles["microsoft__text"]}>{text}</p>
	</div>
);

Waiting.displayName = "Microsoft.Waiting";

const Code = ({ userCode }: { userCode: string }) => {
	const { t } = useTranslation();
	const { isCopied, copy } = useCopyText(userCode);

	const openPage = () => {
		void copy();
		void microsoftApi.openPage();
	}

	return (
		<div className={styles["microsoft__stage"]}>
			<div className={styles["microsoft__code-box"]}>
				<span className={styles["microsoft__text"]}>{t("microsoft.code")}</span>
				<strong className={styles["microsoft__code"]}>{userCode}</strong>
			</div>
			<div className={styles["microsoft__buttons"]}>
				<ButtonWidget
					text={t(isCopied ? "microsoft.copied" : "microsoft.copy")}
					variant="secondary"
					size="medium"
					isWide
					onPress={() => void copy()}
				/>
				<ButtonWidget
					text={t("microsoft.open")}
					variant="primary"
					size="medium"
					endIcon={ArrowUpRightIcon}
					isWide
					onPress={openPage}
				/>
			</div>
			<p className={styles["microsoft__status"]}>
				<LoaderSpinnerWidget
					size={16}
					width={2}
				/>
				{t("microsoft.waiting")}
			</p>
		</div>
	);
}

Code.displayName = "Microsoft.Code";

interface FailedProps {
	retryText: string;
	isOffline: boolean;
	isLoading: boolean;
	onRetry: () => void;
	onSignIn?: () => void;
}

const Failed = ({ retryText, isOffline, isLoading, onRetry, onSignIn }: FailedProps) => {
	const { t } = useTranslation();
	const retry = (
		<ButtonWidget
			text={retryText}
			variant={onSignIn ? "secondary" : "primary"}
			size="medium"
			isWide
			isDisabled={isOffline}
			isLoading={isLoading}
			onPress={onRetry}
		/>
	);
	if (!onSignIn) return retry;

	return (
		<div className={styles["microsoft__buttons"]}>
			{retry}
			<ButtonWidget
				text={t("auth-start.pufferly.title")}
				variant="primary"
				size="medium"
				isWide
				isDisabled={isOffline}
				onPress={onSignIn}
			/>
		</div>
	);
}

Failed.displayName = "Microsoft.Failed";

export const Microsoft = { Waiting, Code, Failed }