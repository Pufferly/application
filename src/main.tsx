import "@/shared/styles/index.scss";
import { createRoot } from "react-dom/client";
import { I18nextProvider } from "react-i18next";
import { App } from "@/app";
import { createI18n, preferredLocale } from "@/i18n/i18n.util";

const i18n = await createI18n(preferredLocale());

await Promise.all(["400", "800"].map(weight => document.fonts.load(`${weight} 16px Inter`, "aя"))).catch(() => undefined);

createRoot(document.getElementById("root") as HTMLElement).render(
	<I18nextProvider i18n={i18n}>
		<App />
	</I18nextProvider>
);