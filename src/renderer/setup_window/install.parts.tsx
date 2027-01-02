import { useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { setupApi } from "@/api/setup.api";
import { ArrowRightCircleIcon, DownloadIcon, PlayIcon } from "@/assets/icons/iconly/bulk";
import styles from "@/renderer/setup_window/app.module.scss";
import { useInstall } from "@/renderer/setup_window/hooks/install.use";
import { Places, Setup as SetupInfo } from "@/renderer/setup_window/interfaces/setup.interface";
import { Setup } from "@/renderer/setup_window/setup.parts";
import { diskOf } from "@/renderer/setup_window/utils/setup.util";
import { Locale } from "@/shared/interfaces/localization.interface";
import { legalUrl } from "@/shared/utils/site-links.util";
import { sizeText } from "@/shared/utils/size-text.util";
import { ButtonWidget, CheckboxWidget, ToggleSwitchWidget } from "@/shared/widget";

const PLACES: (keyof Places)[] = ["desktop", "startMenu", "autostart"];

interface PartProps {
	setup: SetupInfo;
	install: ReturnType<typeof useInstall>;
}

const Welcome = ({ setup, install }: PartProps) => {
	const { t, i18n } = useTranslation();
	const [isAccepted, setIsAccepted] = useState(false);
	const linkTo = (document: "terms" | "privacy") => (
		<a
			href={legalUrl(i18n.language as Locale, document)}
			target="_blank"
			rel="noreferrer"
		/>
	);

	return (
		<Setup.Screen
			title={t("setup.install.welcome.title")}
			text={t("setup.install.welcome.text")}
			actions={(
				<ButtonWidget
					text={t("setup.next")}
					variant="primary"
					endIcon={ArrowRightCircleIcon}
					disabledReason={isAccepted ? undefined : t("setup.install.welcome.not-accepted")}
					onPress={() => install.open("folder")}
				/>
			)}
		>
			<Setup.Note kind="info">{t("setup.install.welcome.size", { size: sizeText(setup.size, i18n.language) })}</Setup.Note>
			<div className={styles["setup__bottom"]}>
				<CheckboxWidget
					isChecked={isAccepted}
					onChange={setIsAccepted}
				>
					<Trans
						t={t}
						i18nKey="terms.accept"
						components={{ terms: linkTo("terms"), privacy: linkTo("privacy") }}
					/>
				</CheckboxWidget>
			</div>
		</Setup.Screen>
	);
}

Welcome.displayName = "Install.Welcome";

const Found = ({ setup: { version, found }, install }: PartProps) => {
	const { t } = useTranslation();
	const kind = !found || found.order < 0 ? "older" : found.order > 0 ? "newer" : "same";

	return (
		<Setup.Screen
			title={t("setup.install.found.title")}
			text={t(`setup.install.found.${kind}`, { installed: found?.version, version })}
			actions={(
				<>
					{kind !== "newer" && (
						<Setup.Link
							text={t("setup.install.found.other-folder")}
							onPress={() => install.open("folder")}
						/>
					)}
					<ButtonWidget
						text={t(`setup.install.found.${kind}-action`)}
						variant="primary"
						icon={kind === "newer" ? PlayIcon : DownloadIcon}
						onPress={kind === "newer" ? () => void setupApi.openInstalled() : () => void install.install(true)}
					/>
				</>
			)}
		>
			{kind !== "newer" && <Setup.Note kind="info">{t("setup.install.found.closing")}</Setup.Note>}
		</Setup.Screen>
	);
}

Found.displayName = "Install.Found";

const Folder = ({ setup: { size, found }, install }: PartProps) => {
	const { t, i18n } = useTranslation();
	const { folder, folderState, places } = install;
	const problem = folderState?.problem;
	const sizeOf = (bytes: number) => sizeText(bytes, i18n.language);
	const numbers = { disk: diskOf(folder), free: sizeOf(folderState?.free ?? 0), needed: sizeOf(size), missing: sizeOf(Math.max(size - (folderState?.free ?? 0), 0)) }

	return (
		<Setup.Screen
			title={t("setup.install.folder.title")}
			actions={(
				<>
					<ButtonWidget
						text={t("setup.back")}
						variant="secondary"
						onPress={() => install.open(found ? "found" : "welcome")}
					/>
					<ButtonWidget
						text={t("setup.install.folder.action")}
						variant="primary"
						icon={DownloadIcon}
						isDisabled={folderState === null}
						disabledReason={problem ? t(`setup.install.folder.${problem}-reason`, numbers) : undefined}
						onPress={() => void install.install(false)}
					/>
				</>
			)}
		>
			<div className={styles["setup__folder"]}>
				<span className={styles["setup__path"]}>{folder}</span>
				<ButtonWidget
					text={t("setup.install.folder.choose")}
					variant="secondary"
					onPress={() => void install.chooseFolder()}
				/>
			</div>
			{problem ? (
				<Setup.Note kind="error">{t(`setup.install.folder.${problem}`, numbers)}</Setup.Note>
			) : (
				<p className={styles["setup__hint"]}>{folderState?.free != null && t("setup.install.folder.space", numbers)}</p>
			)}
			<div className={styles["setup__places"]}>
				{PLACES.map(place => (
					<div
						key={place}
						className={styles["setup__place"]}
					>
						<span>{t(`setup.install.places.${place}`)}</span>
						<ToggleSwitchWidget
							label={t(`setup.install.places.${place}`)}
							isChecked={places[place]}
							onChange={install.changePlace(place)}
						/>
					</div>
				))}
			</div>
		</Setup.Screen>
	);
}

Folder.displayName = "Install.Folder";

const Progress = ({ install: { progress } }: PartProps) => {
	const { t } = useTranslation();

	return (
		<Setup.Screen title={t("setup.install.progress.title")}>
			<Setup.Steps {...progress} />
		</Setup.Screen>
	);
}

Progress.displayName = "Install.Progress";

const Failed = ({ install: { failure, retry } }: PartProps) => {
	const { t } = useTranslation();

	return (
		<Setup.Screen
			title={t("setup.install.failed")}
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
						onPress={retry}
					/>
				</>
			)}
		>
			<Setup.Failed failure={failure} />
		</Setup.Screen>
	);
}

Failed.displayName = "Install.Failed";

const Done = () => {
	const { t } = useTranslation();
	const [isLaunching, setIsLaunching] = useState(true);

	return (
		<Setup.Screen
			title={t("setup.install.done.title")}
			text={t("setup.install.done.text")}
			actions={(
				<ButtonWidget
					text={t(isLaunching ? "setup.install.done.launch" : "setup.install.done.finish")}
					variant="primary"
					icon={isLaunching ? PlayIcon : undefined}
					onPress={() => void (isLaunching ? setupApi.openInstalled() : setupApi.close())}
				/>
			)}
		>
			<CheckboxWidget
				isChecked={isLaunching}
				onChange={setIsLaunching}
			>
				{t("setup.install.done.launch-now")}
			</CheckboxWidget>
			<Setup.Done />
		</Setup.Screen>
	);
}

Done.displayName = "Install.Done";

export const Install = { Welcome, Found, Folder, Progress, Failed, Done }