import clsx from "clsx";
import { motion } from "framer-motion";
import { PropsWithChildren, ReactNode, useId } from "react";
import { Trans, useTranslation } from "react-i18next";
import { ArrowLeft2Icon } from "@/assets/icons/iconly/bold";
import { fadeSlideYAnimated } from "@/renderer/main_window/animated/fade-slide-y.animated";
import { useEscape } from "@/renderer/main_window/hooks/escape.use";
import styles from "@/renderer/main_window/layout/route/auth-route/auth-route.module.scss";
import { mojangRulesUrl } from "@/renderer/main_window/utils/mojang-rules.util";
import { HolidayTitleWidget } from "@/renderer/main_window/widget/holiday-logo/holiday-logo.widget";
import { LanguageSelectWidget } from "@/renderer/main_window/widget/language-select/language-select.widget";
import { useWholePixelCenter } from "@/shared/hooks/whole-pixel-center.use";
import { Locale } from "@/shared/interfaces/localization.interface";
import { TooltipWidget } from "@/shared/widget";

type CardProps = PropsWithChildren<{
	title: string;
	text: ReactNode;
	isTall?: boolean;
	onBack?: () => void;
}>

const Card = ({ title, text, isTall = false, onBack, children }: CardProps) => {
	const { t } = useTranslation();
	const titleId = useId();
	const ref = useWholePixelCenter<HTMLElement>();
	useEscape(onBack);

	return (
		<motion.section
			ref={ref}
			variants={fadeSlideYAnimated}
			initial="initial"
			animate="animate"
			exit="exit"
			aria-labelledby={titleId}
			className={clsx(
				styles["auth__card"],
				{
					[styles["auth__card--tall"]]: isTall
				}
			)}
		>
			{onBack && (
				<div className={styles["auth__back-place"]}>
					<TooltipWidget text={t("auth.back-hint")}>
						<button
							type="button"
							aria-label={t("auth.back")}
							className={styles["auth__back"]}
							onClick={onBack}
						>
							<ArrowLeft2Icon size={24} />
						</button>
					</TooltipWidget>
				</div>
			)}
			<header className={styles["auth__header"]}>
				<div className={styles["auth__logo"]}>
					<HolidayTitleWidget />
				</div>
				<h1
					id={titleId}
					className={styles["auth__title"]}
				>
					{title}
				</h1>
				<p className={styles["auth__text"]}>{text}</p>
			</header>
			{children}
		</motion.section>
	);
}

Card.displayName = "AuthRoute.Card";

const Footer = () => {
	const { t, i18n } = useTranslation();

	return (
		<footer className={styles["auth__footer"]}>
			<p className={styles["auth__rules"]}>
				<Trans
					t={t}
					i18nKey="auth.mojang-rules"
					components={{
						rules: (
							<a
								href={mojangRulesUrl(i18n.language as Locale)}
								target="_blank"
								rel="noreferrer"
							/>
						)
					}}
				/>
			</p>
			<LanguageSelectWidget />
		</footer>
	);
}

Footer.displayName = "AuthRoute.Footer";

export const AuthRoute = { Card, Footer }