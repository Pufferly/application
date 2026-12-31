import clsx from "clsx";
import { PropsWithChildren, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { setupApi } from "@/api/setup.api";
import { windowApi } from "@/api/window.api";
import { CheckIcon, CloseIcon, MinimizeIcon } from "@/assets/icons/custom";
import { DangerIcon, InfoCircleIcon } from "@/assets/icons/iconly/bold";
import styles from "@/renderer/setup_window/app.module.scss";
import { INSTALL_STAGES, SETUP_STEPS } from "@/renderer/setup_window/constants/setup.constant";
import { SetupFailure, SetupProgress } from "@/renderer/setup_window/interfaces/setup.interface";
import { LinearProgressWidget, LoaderSpinnerWidget, LogoMarkWidget, TitleWidget, WindowControlWidget } from "@/shared/widget";
import { useCopyText } from "@/shared/hooks/copy-text.use";

interface HeaderProps {
	text: string;
	isBusy: boolean;
}

const Header = ({ text, isBusy }: HeaderProps) => {
	const { t } = useTranslation();

	return (
		<header
			className={styles["setup__header"]}
			data-tauri-drag-region="deep"
		>
			<LogoMarkWidget size={16} />
			<span className={styles["setup__name"]}>{text}</span>
			<div
				role="group"
				aria-label={t("title-window.label")}
				className={styles["setup__controls"]}
			>
				<WindowControlWidget
					icon={MinimizeIcon}
					size={14}
					label={t("title-window.minimize")}
					onPress={windowApi.minimize}
				/>
				<WindowControlWidget
					icon={CloseIcon}
					size={15}
					label={t("title-window.close")}
					isClose
					disabledReason={isBusy ? t("setup.wait") : undefined}
					onPress={setupApi.close}
				/>
			</div>
		</header>
	);
}

Header.displayName = "Setup.Header";

interface RailProps {
	stage: number;
	text: string;
}

const Rail = ({ stage, text }: RailProps) => {
	const { t } = useTranslation();
	const isDone = stage === INSTALL_STAGES.length - 1;

	return (
		<aside
			className={styles["setup__rail"]}
			data-tauri-drag-region="deep"
		>
			<TitleWidget height={24} />
			<ol className={styles["setup__stages"]}>
				{INSTALL_STAGES.map((name, index) => {
					const isPassed = isDone || index < stage;

					return (
						<li
							key={name}
							aria-current={index === stage ? "step" : undefined}
							className={clsx(
								styles["setup__stage"],
								{
									[styles["setup__stage--passed"]]: isPassed,
									[styles["setup__stage--current"]]: index === stage && !isDone
								}
							)}
						>
							<span className={styles["setup__number"]}>{isPassed ? <CheckIcon size={12} /> : index + 1}</span>
							{t(`setup.stages.${name}`)}
						</li>
					);
				})}
			</ol>
			<span className={styles["setup__version"]}>{text}</span>
		</aside>
	);
}

Rail.displayName = "Setup.Rail";

type NoteProps = PropsWithChildren<{
	kind: "info" | "warning" | "error";
}>

const Note = ({ kind, children }: NoteProps) => {
	const Icon = kind === "info" ? InfoCircleIcon : DangerIcon;

	return (
		<p
			role={kind === "error" ? "alert" : undefined}
			className={clsx(
				styles["setup__note"],
				styles[`setup__note--${kind}`]
			)}
		>
			<Icon size={20} />
			<span>{children}</span>
		</p>
	);
}

Note.displayName = "Setup.Note";

interface ScreenProps {
	title: string;
	text?: string;
	children?: ReactNode;
	actions?: ReactNode;
}

const Screen = ({ title, text, children, actions }: ScreenProps) => (
	<section className={styles["setup__screen"]}>
		<h1 className={styles["setup__title"]}>{title}</h1>
		{text && <p className={styles["setup__text"]}>{text}</p>}
		{children}
		{actions && <footer className={styles["setup__actions"]}>{actions}</footer>}
	</section>
);

Screen.displayName = "Setup.Screen";

interface LinkProps {
	text: string;
	onPress: () => void;
}

const Link = ({ text, onPress }: LinkProps) => (
	<button
		type="button"
		className={styles["setup__link"]}
		onClick={onPress}
	>
		{text}
	</button>
);

Link.displayName = "Setup.Link";

const Steps = ({ step, percent }: SetupProgress) => {
	const { t } = useTranslation();
	const current = SETUP_STEPS.indexOf(step);

	return (
		<>
			<LinearProgressWidget
				value={percent}
				max={100}
				label={t("setup.install.progress.title")}
			/>
			<ul className={styles["setup__steps"]}>
				{SETUP_STEPS.map((name, index) => {
					const isPassed = index < current || percent === 100;

					return (
						<li
							key={name}
							className={clsx(
								styles["setup__step"],
								{
									[styles["setup__step--passed"]]: isPassed,
									[styles["setup__step--current"]]: index === current && !isPassed
								}
							)}
						>
							<span className={styles["setup__sign"]}>
								{isPassed && <CheckIcon size={16} />}
								{!isPassed && index === current && (
									<LoaderSpinnerWidget
										size={16}
										width={2}
									/>
								)}
							</span>
							{t(`setup.install.progress.${name}`)}
						</li>
					);
				})}
			</ul>
		</>
	);
}

Steps.displayName = "Setup.Steps";

const Failed = ({ failure }: { failure: SetupFailure | null }) => {
	const { t } = useTranslation();

	return failure && <Note kind="error">{t(`setup.failures.${failure.code}`)}</Note>;
}

Failed.displayName = "Setup.Failed";

const CopyDetails = ({ failure }: { failure: SetupFailure | null }) => {
	const { t } = useTranslation();
	const { isCopied, copy } = useCopyText(failure ? `${failure.code}: ${failure.details}` : "");

	return (
		<Link
			text={t(isCopied ? "setup.copied" : "setup.copy")}
			onPress={() => void copy()}
		/>
	);
}

CopyDetails.displayName = "Setup.CopyDetails";

const Done = () => (
	<span className={styles["setup__done"]}>
		<CheckIcon size={28} />
	</span>
);

Done.displayName = "Setup.Done";

export const Setup = { Header, Rail, Note, Screen, Link, Steps, Failed, CopyDetails, Done }