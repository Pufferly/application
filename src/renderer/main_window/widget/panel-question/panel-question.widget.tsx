import { AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";
import { usePanelQuestion } from "@/renderer/main_window/hooks/panel-question.use";
import { apiErrorText } from "@/renderer/main_window/utils/api-error.util";
import styles from "@/renderer/main_window/widget/panel-question/panel-question.module.scss";
import { PopupWidget } from "@/renderer/main_window/widget/popup/popup.widget";
import { ButtonWidget } from "@/shared/widget";

export const PanelQuestionWidget = ({ name }: { name: string }) => {
	const { t, i18n } = useTranslation();
	const { question, error, isExpired, isAnswering, allow, deny, close } = usePanelQuestion();
	const errorText = error && !isExpired ? apiErrorText(t, i18n.language, error) : null;

	return (
		<AnimatePresence>
			{question && isExpired && (
				<PopupWidget
					key="expired"
					title={t("panel-question.expired.title")}
					text={t("panel-question.expired.text")}
					actions={
						<ButtonWidget
							text={t("panel-question.expired.close")}
							variant="secondary"
							onPress={close}
						/>
					}
					onClose={close}
				/>
			)}
			{question && !isExpired && (
				<PopupWidget
					key={question.id}
					title={t("panel-question.title")}
					text={errorText ?? t("panel-question.text")}
					actions={
						<>
							<ButtonWidget
								text={t("panel-question.deny")}
								variant="secondary"
								onPress={deny}
							/>
							<ButtonWidget
								text={t("panel-question.allow")}
								variant="primary"
								isLoading={isAnswering}
								onPress={() => void allow()}
							/>
						</>
					}
					onClose={deny}
				>
					<div
						role="img"
						aria-label={[...question.code].join(" ")}
						className={styles["panel-question__code"]}
					>
						{[...question.code].map((letter, index) => (
							<span
								key={index}
								className={styles["panel-question__letter"]}
							>
								{letter}
							</span>
						))}
					</div>
					<dl className={styles["panel-question__facts"]}>
						<dt>{t("panel-question.account")}</dt>
						<dd>{name}</dd>
						<dt>{t("panel-question.browser")}</dt>
						<dd>{question.browser}</dd>
					</dl>
				</PopupWidget>
			)}
		</AnimatePresence>
	);
}

PanelQuestionWidget.displayName = "PanelQuestionWidget";