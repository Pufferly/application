import { AnimatePresence } from "framer-motion";
import { useLocation } from "react-router";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { useAccount } from "@/renderer/main_window/context/account.context";
import { useIsGameBusy } from "@/renderer/main_window/context/game.context";
import { useServiceStatus } from "@/renderer/main_window/hooks/service-status.use";
import { useTermsNotice } from "@/renderer/main_window/hooks/terms-notice.use";
import { TermsPopup } from "@/renderer/main_window/layout/terms-popup/terms-popup.parts";

export const TermsPopupLayout = () => {
	const { pathname } = useLocation();
	const { profile, terms } = useAccount();
	const { isSeen, markSeen } = useTermsNotice(terms?.version);
	const isBusy = useIsGameBusy();
	const isOffline = useServiceStatus() !== null;
	const isQuiet = isBusy || isOffline || pathname === ROUTES.account;
	const shown = profile && !isQuiet ? terms : null;

	return (
		<AnimatePresence>
			{shown?.isInForce && (
				<TermsPopup.Consent
					key="consent"
					terms={shown}
				/>
			)}
			{shown && !shown.isInForce && !isSeen && (
				<TermsPopup.Notice
					key="notice"
					terms={shown}
					onClose={markSeen}
				/>
			)}
		</AnimatePresence>
	);
}

TermsPopupLayout.displayName = "TermsPopupLayout";