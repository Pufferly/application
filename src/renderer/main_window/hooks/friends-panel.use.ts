import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { friendsApi } from "@/api/friends.api";
import { NICKNAME } from "@/renderer/main_window/constants/friends.constant";
import { useAccount } from "@/renderer/main_window/context/account.context";
import { FoundPlayer, FriendChange, FriendConfirm, FriendMenu, FriendsState, FriendsTab, Player } from "@/renderer/main_window/interfaces/friends.interface";
import { Notice } from "@/renderer/main_window/interfaces/notice.interface";
import { friendsErrorText } from "@/renderer/main_window/utils/friends.util";
import { useAsyncLoading } from "@/shared/hooks/async-loading.use";
import { copyText } from "@/shared/utils/clipboard.util";

const COPIED_TIME = 2000;
const SILENCE: Notice = { text: null, kind: "error" }

export const useFriendsPanel = ({ lists, refresh }: FriendsState) => {
	const { t, i18n } = useTranslation();
	const { profile } = useAccount();
	const { isLoading: isSending, load: send } = useAsyncLoading();
	const isChangingRef = useRef(false);
	const [tab, setTab] = useState<FriendsTab>("friends");
	const [query, setQuery] = useState("");
	const [nickname, setNickname] = useState("");
	const [nicknameError, setNicknameError] = useState<string | null>(null);
	const [found, setFound] = useState<FoundPlayer[] | null>(null);
	const [notice, setNotice] = useState(SILENCE);
	const [isFailed, setIsFailed] = useState(false);
	const [menu, setMenu] = useState<FriendMenu | null>(null);
	const [confirm, setConfirm] = useState<FriendConfirm | null>(null);

	const errorText = useCallback((error: unknown) => friendsErrorText(t, i18n.language, error), [t, i18n.language]);

	const reload = useCallback(async () => {
		setIsFailed(false);
		try {
			await refresh();
		} catch (error) {
			setIsFailed(true);
			setNotice({ text: errorText(error), kind: "error" });
		}
	}, [refresh, errorText]);

	const reloadRef = useRef(reload);
	useEffect(() => {
		void reloadRef.current();
	}, []);

	useEffect(() => {
		if (notice.kind !== "success") return;
		const timer = window.setTimeout(() => setNotice(SILENCE), COPIED_TIME);
		return () => window.clearTimeout(timer);
	}, [notice]);

	const visible = <Listed extends Player>(players: Listed[]) => players.filter(({ name }) => name.toLowerCase().includes(query.trim().toLowerCase()));

	const changeNickname = (value: string) => {
		setNickname(value);
		setNicknameError(null);
		setFound(null);
	}

	const changeTab = (next: FriendsTab) => {
		setTab(next);
		setQuery("");
		changeNickname("");
		setNotice(SILENCE);
	}

	const request = async (player: FoundPlayer) => {
		if (player.relation !== "none") {
			setNicknameError(t(`friends.add.${player.relation}`));
			return;
		}
		await friendsApi.change(player.id, "request");
		changeNickname("");
		await reload();
	}

	const find = async (name: string) => {
		const players = await friendsApi.find(name);
		const isOwn = [profile?.nickname, profile?.minecraftName].some(own => own?.toLowerCase() === name.toLowerCase());
		if (players.length === 0) setNicknameError(t(isOwn ? "friends.add.self" : "friends.add.not-found"));
		else if (players.length === 1) await request(players[0]);
		else setFound(players);
	}

	const add = async (action: () => Promise<void>) => {
		setNotice(SILENCE);
		setNicknameError(null);
		await send(action).catch(error => setNicknameError(errorText(error)));
	}

	const submit = (event: FormEvent) => {
		event.preventDefault();
		const name = nickname.trim();
		if (!name) return;
		if (NICKNAME.test(name)) void add(() => find(name));
		else setNicknameError(t("friends.add.wrong"));
	}

	const change = async (player: Player, kind: FriendChange) => {
		if (isChangingRef.current) return;
		isChangingRef.current = true;
		setNotice(SILENCE);
		try {
			await friendsApi.change(player.id, kind);
		} catch (error) {
			setNotice({ text: errorText(error), kind: "error" });
		}
		await reload();
		isChangingRef.current = false;
	}

	const copyName = async ({ name }: Player) => {
		if (await copyText(name)) setNotice({ text: t("friends.menu.copied"), kind: "success" });
	}

	const agree = () => {
		if (confirm) void change(confirm.player, confirm.change);
		setConfirm(null);
	}

	return {
		tab, query, nickname, nicknameError, found, notice, isFailed, isSending, menu, confirm,
		friends: visible(lists?.friends ?? []),
		blocked: visible(lists?.blocked ?? []),
		changeTab, setQuery, changeNickname, submit, reload, change, copyName, setMenu, setConfirm, agree,
		add: (player: FoundPlayer) => void add(() => request(player)),
		closeMenu: useCallback(() => setMenu(null), []),
		closeConfirm: useCallback(() => setConfirm(null), [])
	}
}