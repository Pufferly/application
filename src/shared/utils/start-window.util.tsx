import "@/assets/styles/index.scss";
import { MotionConfig } from "framer-motion";
import { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { I18nextProvider } from "react-i18next";
import { languageApi } from "@/api/language.api";
import { DEFAULT_LOCALE } from "@/shared/constants/localization.constant";
import { createI18n } from "@/shared/utils/i18n.util";
import { blockBrowserDefaults } from "@/shared/utils/browser-defaults.util";

export const startWindow = async (content: ReactNode, ready?: Promise<void>) => {
	blockBrowserDefaults();
	const i18n = await createI18n(await languageApi.get().catch(() => DEFAULT_LOCALE));
	await Promise.all(["400", "800"].map(weight => document.fonts.load(`${weight} 16px Inter`, "aя"))).catch(() => undefined);
	await ready;
	createRoot(document.getElementById("root") as HTMLElement).render(
		<I18nextProvider i18n={i18n}>
			<MotionConfig reducedMotion="user">{content}</MotionConfig>
		</I18nextProvider>
	);
}