import { PropsWithChildren } from "react";
import { useTranslation } from "react-i18next";
import { ArrowRightCircleIcon } from "@/assets/icons/iconly/bulk";
import styles from "@/renderer/main_window/layout/route/auth-route/auth-form.module.scss";
import { ButtonWidget, TooltipWidget, WholePixelText } from "@/shared/widget";

type RootProps = PropsWithChildren<{
	isReady: boolean;
	onSubmit: () => void;
}>

const Root = ({ isReady, onSubmit, children }: RootProps) => (
	<form
		className={styles["auth-form"]}
		noValidate
		onSubmit={event => {
			event.preventDefault();
			if (isReady) onSubmit();
		}}
	>
		{children}
	</form>
);

Root.displayName = "AuthForm.Root";

const Fields = ({ children }: PropsWithChildren) => <div className={styles["auth-form__fields"]}>{children}</div>;

Fields.displayName = "AuthForm.Fields";

const Row = ({ children }: PropsWithChildren) => <div className={styles["auth-form__row"]}>{children}</div>;

Row.displayName = "AuthForm.Row";

const Aside = ({ children }: PropsWithChildren) => <div className={styles["auth-form__aside"]}>{children}</div>;

Aside.displayName = "AuthForm.Aside";

const Footer = ({ children }: PropsWithChildren) => <div className={styles["auth-form__footer"]}>{children}</div>;

Footer.displayName = "AuthForm.Footer";

interface LinkProps {
	text: string;
	onPress?: () => void;
}

const Link = ({ text, onPress }: LinkProps) => {
	const { t } = useTranslation();
	const link = (
		<button
			type="button"
			aria-disabled={!onPress}
			className={styles["auth-form__link"]}
			onClick={onPress}
		>
			<WholePixelText>{text}</WholePixelText>
		</button>
	);

	return onPress ? link : <TooltipWidget text={t("auth.soon")}>{link}</TooltipWidget>;
}

Link.displayName = "AuthForm.Link";

interface SwitchProps {
	question: string;
	action: string;
	onPress?: () => void;
}

const Switch = ({ question, action, onPress }: SwitchProps) => (
	<div className={styles["auth-form__switch"]}>
		<span>{question}</span>
		<Link
			text={action}
			onPress={onPress}
		/>
	</div>
);

Switch.displayName = "AuthForm.Switch";

interface SubmitProps {
	text: string;
	isOffline: boolean;
	isLoading: boolean;
	disabledReason: string | null;
}

const Submit = ({ text, isOffline, isLoading, disabledReason }: SubmitProps) => (
	<ButtonWidget
		type="submit"
		text={text}
		variant="primary"
		size="medium"
		endIcon={ArrowRightCircleIcon}
		isDisabled={isOffline}
		isLoading={isLoading}
		disabledReason={isOffline ? undefined : disabledReason ?? undefined}
	/>
);

Submit.displayName = "AuthForm.Submit";

export const AuthForm = { Root, Fields, Row, Aside, Footer, Link, Switch, Submit }