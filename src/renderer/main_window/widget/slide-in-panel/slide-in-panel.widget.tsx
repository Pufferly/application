import { AnimatePresence } from "framer-motion";
import { SlideInPanel, SlideInPanelProps } from "@/renderer/main_window/widget/slide-in-panel/slide-in-panel.parts";

interface SlideInPanelWidgetProps extends SlideInPanelProps {
	isOpen: boolean;
}

export const SlideInPanelWidget = ({ isOpen, ...panel }: SlideInPanelWidgetProps) => (
	<AnimatePresence>
		{isOpen && <SlideInPanel.Overlay {...panel} />}
	</AnimatePresence>
);

SlideInPanelWidget.displayName = "SlideInPanelWidget";