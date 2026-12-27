import clsx from "clsx";
import { AnimatePresence } from "framer-motion";
import { KeyboardEvent, PropsWithChildren, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { CheckIcon, CloseIcon } from "@/assets/icons/custom";
import { AddUserIcon, ChatIcon, UnlockIcon, UsersIcon } from "@/assets/icons/iconly/bold";
import { LockIcon } from "@/assets/icons/iconly/bulk";
import { NICKNAME_LENGTH } from "@/renderer/main_window/constants/friends.constant";
import { useFriendsPanel } from "@/renderer/main_window/hooks/friends-panel.use";
import { FriendLists, FriendsState, Player } from "@/renderer/main_window/interfaces/friends.interface";
import styles from "@/renderer/main_window/layout/friends-panel/friends-panel.module.scss";
import { AccountMenu } from "@/renderer/main_window/widget/account-menu/account-menu.parts";
import { ContextMenuWidget } from "@/renderer/main_window/widget/context-menu/context-menu.widget";
import { NoticeWidget } from "@/renderer/main_window/widget/notice/notice.widget";
import { PopupWidget } from "@/renderer/main_window/widget/popup/popup.widget";
import { SlideInPanel } from "@/renderer/main_window/widget/slide-in-panel/slide-in-panel.parts";
import { ButtonWidget, IconButtonWidget, InputFloatingWidget, InputSearchWidget, TabsWidget } from "@/shared/widget";

const SKELETON_ROWS = [0, 1, 2, 3];

type PanelState = ReturnType<typeof useFriendsPanel>;

const Group = ({ title, count, children }: PropsWithChildren<{ title: string; count: number }>) => (
	<section className={styles["friends-panel__group"]}>
		<h3 className={styles["friends-panel__group-title"]}>
			{title}
			<span className={styles["friends-panel__group-count"]}>{count}</span>
		</h3>
		<ul className={styles["friends-panel__list"]}>{children}</ul>
	</section>
);

Group.displayName = "Friends.Group";

interface RowProps {
	player: Player;
	text?: string;
	isOnline?: boolean;
	actions?: ReactNode;
	onMenu?: (left: number, top: number) => void;
}

const Row = ({ player: { name, account, skinUrl }, text, isOnline, actions, onMenu }: RowProps) => {
	const { t } = useTranslation();

	const openByKey = (event: KeyboardEvent<HTMLLIElement>) => {
		const isMenuKey = event.key === "ContextMenu" || event.shiftKey && event.key === "F10";
		const isPress = event.target === event.currentTarget && (event.key === "Enter" || event.key === " ");
		if (!onMenu || !isMenuKey && !isPress) return;
		event.preventDefault();
		const { left, bottom } = event.currentTarget.getBoundingClientRect();
		onMenu(left, bottom);
	}

	return (
		<li
			tabIndex={onMenu ? 0 : undefined}
			aria-haspopup={onMenu ? "menu" : undefined}
			className={styles["friends-panel__row"]}
			onKeyDown={openByKey}
			onContextMenu={event => {
				event.preventDefault();
				onMenu?.(event.clientX, event.clientY);
			}}
		>
			<span className={styles["friends-panel__head"]}>
				<AccountMenu.Head
					name={name}
					skin={skinUrl}
					size="medium"
				/>
				{isOnline !== undefined && (
					<span
						className={clsx(
							styles["friends-panel__dot"],
							{
								[styles["friends-panel__dot--online"]]: isOnline
							}
						)}
					/>
				)}
			</span>
			<div className={styles["friends-panel__texts"]}>
				<AccountMenu.Name
					name={name}
					provider={account}
				/>
				<span className={styles["friends-panel__text"]}>{text ?? t(`auth-start.${account}.title`)}</span>
			</div>
			{actions && <div className={styles["friends-panel__actions"]}>{actions}</div>}
		</li>
	);
}

Row.displayName = "Friends.Row";

const Empty = ({ text }: { text: string }) => <p className={styles["friends-panel__empty"]}>{text}</p>;

Empty.displayName = "Friends.Empty";

const Skeleton = () => (
	<div
		aria-hidden
		className={styles["friends-panel__list"]}
	>
		{SKELETON_ROWS.map(row => (
			<div
				key={row}
				className={styles["friends-panel__skeleton"]}
			/>
		))}
	</div>
);

Skeleton.displayName = "Friends.Skeleton";

const Toolbar = ({ panel, lists }: { panel: PanelState; lists: FriendLists | null }) => {
	const { t } = useTranslation();

	return (
		<div className={styles["friends-panel__toolbar"]}>
			<TabsWidget
				label={t("friends.tabs.label")}
				tabs={[
					{ value: "friends", label: t("friends.title") },
					{ value: "requests", label: t("friends.tabs.requests"), count: lists?.incoming.length },
					{ value: "blocked", label: t("friends.tabs.blocked") }
				]}
				value={panel.tab}
				onChange={panel.changeTab}
			/>
			{panel.tab === "requests" ? (
				<form onSubmit={panel.submit}>
					<InputFloatingWidget
						name="friend-nickname"
						label={t("friends.add.label")}
						value={panel.nickname}
						error={panel.nicknameError}
						maxLength={NICKNAME_LENGTH}
						action={(
							<IconButtonWidget
								variant="plain"
								type="submit"
								icon={AddUserIcon}
								size={20}
								label={t("friends.add.send")}
								isDisabled={!panel.nickname.trim()}
								isLoading={panel.isSending}
							/>
						)}
						onChange={panel.changeNickname}
					/>
				</form>
			) : (
				<InputSearchWidget
					key={panel.tab}
					value={panel.query}
					label={t(panel.tab === "blocked" ? "friends.blocked.search" : "friends.search")}
					clearLabel={t("friends.clear")}
					onChange={panel.setQuery}
				/>
			)}
		</div>
	);
}

Toolbar.displayName = "Friends.Toolbar";

const FriendList = ({ panel, lists }: { panel: PanelState; lists: FriendLists }) => {
	const { t } = useTranslation();
	if (panel.friends.length === 0) return <Empty text={t(lists.friends.length === 0 ? "friends.empty" : "friends.nothing-found")} />;

	const groups = [
		{ key: "online", friends: panel.friends.filter(({ isOnline }) => isOnline) },
		{ key: "offline", friends: panel.friends.filter(({ isOnline }) => !isOnline) }
	];

	return groups.filter(({ friends }) => friends.length > 0).map(({ key, friends }) => (
		<Group
			key={key}
			title={t(`friends.${key}`)}
			count={friends.length}
		>
			{friends.map(player => (
				<Row
					key={player.id}
					player={player}
					text={t(`friends.${key}`)}
					isOnline={player.isOnline}
					actions={(
						<IconButtonWidget
							icon={ChatIcon}
							label={t("friends.menu.message")}
							disabledReason={t("auth.soon")}
						/>
					)}
					onMenu={(left, top) => panel.setMenu({ player, left, top })}
				/>
			))}
		</Group>
	));
}

FriendList.displayName = "Friends.FriendList";

const Requests = ({ panel, lists: { incoming, sent } }: { panel: PanelState; lists: FriendLists }) => {
	const { t } = useTranslation();
	const { found } = panel;

	return (
		<>
			{found && (
				<Group
					title={t("friends.add.found")}
					count={found.length}
				>
					{found.map(player => (
						<Row
							key={player.id}
							player={player}
							text={player.relation === "none" ? undefined : t(`friends.add.${player.relation}`)}
							actions={player.relation === "none" && (
								<IconButtonWidget
									icon={AddUserIcon}
									label={t("friends.add.send")}
									isDisabled={panel.isSending}
									onPress={() => panel.add(player)}
								/>
							)}
						/>
					))}
				</Group>
			)}
			{!found && incoming.length === 0 && sent.length === 0 && <Empty text={t("friends.requests.empty")} />}
			{incoming.length > 0 && (
				<Group
					title={t("friends.requests.incoming")}
					count={incoming.length}
				>
					{incoming.map(player => (
						<Row
							key={player.id}
							player={player}
							text={t("friends.requests.incoming-text")}
							actions={(
								<>
									<IconButtonWidget
										icon={CheckIcon}
										label={t("friends.requests.accept")}
										onPress={() => void panel.change(player, "accept")}
									/>
									<IconButtonWidget
										icon={CloseIcon}
										label={t("friends.requests.decline")}
										onPress={() => void panel.change(player, "remove-request")}
									/>
								</>
							)}
						/>
					))}
				</Group>
			)}
			{sent.length > 0 && (
				<Group
					title={t("friends.requests.sent")}
					count={sent.length}
				>
					{sent.map(player => (
						<Row
							key={player.id}
							player={player}
							text={t("friends.requests.sent-text")}
							actions={(
								<IconButtonWidget
									icon={CloseIcon}
									label={t("friends.requests.cancel")}
									onPress={() => void panel.change(player, "remove-request")}
								/>
							)}
						/>
					))}
				</Group>
			)}
		</>
	);
}

Requests.displayName = "Friends.Requests";

const Blocked = ({ panel, lists }: { panel: PanelState; lists: FriendLists }) => {
	const { t } = useTranslation();
	if (panel.blocked.length === 0) return <Empty text={t(lists.blocked.length === 0 ? "friends.blocked.empty" : "friends.nothing-found")} />;

	return (
		<Group
			title={t("friends.tabs.blocked")}
			count={panel.blocked.length}
		>
			{panel.blocked.map(player => (
				<Row
					key={player.id}
					player={player}
					actions={(
						<IconButtonWidget
							icon={UnlockIcon}
							label={t("friends.blocked.unblock")}
							onPress={() => void panel.change(player, "unblock")}
						/>
					)}
				/>
			))}
		</Group>
	);
}

Blocked.displayName = "Friends.Blocked";

const LISTS = { friends: FriendList, requests: Requests, blocked: Blocked }

const Overlays = ({ panel: { menu, confirm, closeMenu, closeConfirm, setConfirm, copyName, agree } }: { panel: PanelState }) => {
	const { t } = useTranslation();

	return (
		<>
			<AnimatePresence>
				{menu && (
					<ContextMenuWidget
						key={`${menu.player.id}-${menu.left}-${menu.top}`}
						label={menu.player.name}
						left={menu.left}
						top={menu.top}
						entries={[
							{ text: t("friends.menu.message"), disabledReason: t("auth.soon") },
							{ text: t("friends.menu.copy"), onPress: () => void copyName(menu.player) },
							"divider",
							{ text: t("friends.menu.remove"), isDanger: true, onPress: () => setConfirm({ player: menu.player, change: "remove" }) },
							{ text: t("friends.menu.block"), isDanger: true, onPress: () => setConfirm({ player: menu.player, change: "block" }) }
						]}
						onClose={closeMenu}
					/>
				)}
			</AnimatePresence>
			<AnimatePresence>
				{confirm && (
					<PopupWidget
						title={t(`friends.${confirm.change}.title`, { name: confirm.player.name })}
						text={t(`friends.${confirm.change}.text`, { name: confirm.player.name })}
						actions={(
							<>
								<ButtonWidget
									variant="secondary"
									text={t("friends.cancel")}
									borderRadius="12px"
									onPress={closeConfirm}
								/>
								<ButtonWidget
									variant="danger"
									text={t(`friends.menu.${confirm.change}`)}
									icon={confirm.change === "block" ? LockIcon : undefined}
									borderRadius="12px"
									onPress={agree}
								/>
							</>
						)}
						onClose={closeConfirm}
					/>
				)}
			</AnimatePresence>
		</>
	);
}

Overlays.displayName = "Friends.Overlays";

const Panel = ({ state, onClose }: { state: FriendsState; onClose: () => void }) => {
	const { t } = useTranslation();
	const panel = useFriendsPanel(state);
	const { lists } = state;
	const List = LISTS[panel.tab];

	return (
		<>
			<SlideInPanel.Overlay
				title={t("friends.title")}
				icon={UsersIcon}
				isNarrow
				toolbar={(
					<Toolbar
						panel={panel}
						lists={lists}
					/>
				)}
				onClose={onClose}
			>
				<NoticeWidget {...panel.notice} />
				{lists && (
					<List
						panel={panel}
						lists={lists}
					/>
				)}
				{!lists && !panel.isFailed && <Skeleton />}
				{!lists && panel.isFailed && (
					<ButtonWidget
						variant="secondary"
						text={t("friends.retry")}
						borderRadius="12px"
						onPress={() => void panel.reload()}
					/>
				)}
			</SlideInPanel.Overlay>
			<Overlays panel={panel} />
		</>
	);
}

Panel.displayName = "Friends.Panel";

export const Friends = { Group, Row, Empty, Skeleton, Toolbar, FriendList, Requests, Blocked, Overlays, Panel }