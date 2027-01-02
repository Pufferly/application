import { useTranslation } from "react-i18next";
import { setupApi } from "@/api/setup.api";
import { DeleteIcon } from "@/assets/icons/iconly/bulk";
import styles from "@/renderer/setup_window/app.module.scss";
import { useUninstall } from "@/renderer/setup_window/hooks/uninstall.use";
import { Setup as SetupInfo } from "@/renderer/setup_window/interfaces/setup.interface";
import { Setup } from "@/renderer/setup_window/setup.parts";
import { sizeText } from "@/shared/utils/size-text.util";
import { ButtonWidget, CheckboxWidget, LinearProgressWidget } from "@/shared/widget";

interface PartProps {
	uninstall: ReturnType<typeof useUninstall>;
}

const CancelButton = () => {
	const { t } = useTranslation();

	return (
		<ButtonWidget
			text={t("setup.cancel")}
			variant="secondary"
			onPress={() => void setupApi.close()}
		/>
	);
}

CancelButton.displayName = "Uninstall.CancelButton";

const Question = ({ setup: { dataFolder }, uninstall }: PartProps & { setup: SetupInfo }) => {
	const { t, i18n } = useTranslation();
	const { isWiping, setIsWiping, dataSize, isAsking, ask } = uninstall;

	return (
		<Setup.Screen
			title={t("setup.uninstall.question.title")}
			text={t("setup.uninstall.question.text")}
			actions={(
				<>
					<CancelButton />
					<ButtonWidget
						text={t("setup.uninstall.action")}
						variant="danger"
						icon={DeleteIcon}
						isLoading={isAsking}
						onPress={ask}
					/>
				</>
			)}
		>
			<CheckboxWidget
				isChecked={isWiping}
				onChange={setIsWiping}
			>
				<strong className={styles["setup__strong"]}>{t("setup.uninstall.question.wipe")}</strong>
				<span className={styles["setup__detail"]}>
					{dataSize === null ? dataFolder : t("setup.uninstall.question.size", { size: sizeText(dataSize, i18n.language), folder: dataFolder })}
				</span>
			</CheckboxWidget>
			{isWiping ? (
				<Setup.Note kind="warning">{t("setup.uninstall.question.warning")}</Setup.Note>
			) : (
				<p className={styles["setup__hint"]}>{t("setup.uninstall.question.hint")}</p>
			)}
		</Setup.Screen>
	);
}

Question.displayName = "Uninstall.Question";

const Open = ({ uninstall }: PartProps) => {
	const { t } = useTranslation();

	return (
		<Setup.Screen
			title={t("setup.uninstall.open.title")}
			text={t("setup.uninstall.open.text")}
			actions={(
				<>
					<CancelButton />
					<ButtonWidget
						text={t("setup.uninstall.open.action")}
						variant="danger"
						icon={DeleteIcon}
						onPress={() => void uninstall.uninstall()}
					/>
				</>
			)}
		>
			<Setup.Note kind="warning">{t("setup.uninstall.open.warning")}</Setup.Note>
		</Setup.Screen>
	);
}

Open.displayName = "Uninstall.Open";

const Progress = ({ uninstall: { progress } }: PartProps) => {
	const { t } = useTranslation();

	return (
		<Setup.Screen
			title={t("setup.uninstall.progress")}
		>
			<LinearProgressWidget
				value={progress.percent}
				max={100}
				label={t("setup.uninstall.progress")}
			/>
		</Setup.Screen>
	);
}

Progress.displayName = "Uninstall.Progress";

const Failed = ({ uninstall: { failure, uninstall } }: PartProps) => {
	const { t } = useTranslation();

	return (
		<Setup.Screen
			title={t("setup.uninstall.failed")}
			actions={(
				<>
					<Setup.CopyDetails failure={failure} />
					<ButtonWidget
						text={t("setup.close")}
						variant="secondary"
						onPress={() => void setupApi.close()}
					/>
					<ButtonWidget
						text={t("setup.retry")}
						variant="primary"
						onPress={() => void uninstall()}
					/>
				</>
			)}
		>
			<Setup.Failed failure={failure} />
		</Setup.Screen>
	);
}

Failed.displayName = "Uninstall.Failed";

const Done = ({ uninstall: { isWiping } }: PartProps) => {
	const { t } = useTranslation();

	return (
		<Setup.Screen
			title={t("setup.uninstall.done.title")}
			text={t(isWiping ? "setup.uninstall.done.wiped" : "setup.uninstall.done.kept")}
			actions={(
				<>
					{!isWiping && (
						<ButtonWidget
							text={t("setup.uninstall.done.open-folder")}
							variant="secondary"
							onPress={() => void setupApi.openDataFolder()}
						/>
					)}
					<ButtonWidget
						text={t("setup.close")}
						variant="primary"
						onPress={() => void setupApi.close()}
					/>
				</>
			)}
		>
			<Setup.Done />
		</Setup.Screen>
	);
}

Done.displayName = "Uninstall.Done";

export const Uninstall = { Question, Open, Progress, Failed, Done }