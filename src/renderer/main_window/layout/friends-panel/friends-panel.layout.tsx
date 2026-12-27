import { AnimatePresence } from "framer-motion";
import { FriendsState } from "@/renderer/main_window/interfaces/friends.interface";
import { Friends } from "@/renderer/main_window/layout/friends-panel/friends-panel.parts";

interface FriendsPanelLayoutProps {
	isOpen: boolean;
	state: FriendsState;
	onClose: () => void;
}

export const FriendsPanelLayout = ({ isOpen, state, onClose }: FriendsPanelLayoutProps) => (
	<AnimatePresence>
		{isOpen && (
			<Friends.Panel
				state={state}
				onClose={onClose}
			/>
		)}
	</AnimatePresence>
);

FriendsPanelLayout.displayName = "FriendsPanelLayout";