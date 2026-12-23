import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useCountdown } from "@/renderer/main_window/hooks/countdown.use";
import { countdownOf } from "@/renderer/main_window/utils/countdown.util";
import styles from "@/renderer/main_window/widget/resend-code/resend-code.module.scss";
import { WholePixelText } from "@/shared/widget";

interface ResendCodeWidgetProps {
	availableAt: number;
	isDisabled: boolean;
	onResend: () => Promise<void>;
}

export const ResendCodeWidget = ({ availableAt, isDisabled, onResend }: ResendCodeWidgetProps) => {
	const { t } = useTranslation();
	const left = useCountdown(availableAt);
	const [isSending, setIsSending] = useState(false);
	const isOff = left > 0 || isSending || isDisabled;

	const resend = async () => {
		setIsSending(true);
		await onResend();
		setIsSending(false);
	}

	return (
		<div className={styles["resend-code"]}>
			<button
				type="button"
				aria-disabled={isOff}
				className={styles["resend-code__button"]}
				onClick={isOff ? undefined : () => void resend()}
			>
				<WholePixelText>{left ? t("resend-code.later", { time: countdownOf(left) }) : t("resend-code.now")}</WholePixelText>
			</button>
		</div>
	);
}

ResendCodeWidget.displayName = "ResendCodeWidget";