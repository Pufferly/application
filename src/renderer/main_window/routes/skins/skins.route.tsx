import clsx from "clsx";
import { AnimatePresence } from "framer-motion";
import { lazy, Suspense, useState } from "react";
import { useTranslation } from "react-i18next";
import { useAccount } from "@/renderer/main_window/context/account.context";
import { useCapeWardrobe } from "@/renderer/main_window/hooks/cape-wardrobe.use";
import { useSkinWardrobe } from "@/renderer/main_window/hooks/skin-wardrobe.use";
import { Profile } from "@/renderer/main_window/interfaces/account.interface";
import { Lists } from "@/renderer/main_window/routes/skins/skins-lists.parts";
import styles from "@/renderer/main_window/routes/skins/skins.module.scss";
import { Skins } from "@/renderer/main_window/routes/skins/skins.parts";
import { providerOf } from "@/renderer/main_window/utils/profile.util";
import { NoticeWidget } from "@/renderer/main_window/widget/notice/notice.widget";
import { TabsWidget, WholePixelText } from "@/shared/widget";

const PlayerCharacterWidget = lazy(() => import("@/renderer/main_window/widget/player-character/player-character.widget"));

const TABS = ["skins", "capes"] as const;

type Tab = typeof TABS[number];

interface OpenTab {
	name: Tab;
	side: "left" | "right" | null;
}

interface WardrobeProps {
	profile: Profile;
	tab: OpenTab;
}

const Wardrobe = ({ profile, tab: { name: tab, side } }: WardrobeProps) => {
	const { t } = useTranslation();
	const skins = useSkinWardrobe(profile.id, providerOf(profile) === "microsoft");
	const capes = useCapeWardrobe(profile.id);
	const { adding, shown } = skins;
	const skinError = skins.error ?? (adding.isBroken ? t("skins.errors.skin-broken") : null);

	return (
		<div className={styles["skins__columns"]}>
			<div className={styles["skins__character"]}>
				<Suspense>
					<PlayerCharacterWidget
						profile={profile}
						skinUrl={shown.url}
						skinModel={shown.model}
						capeUrl={capes.worn?.image ?? null}
						isFromBack={tab === "capes"}
					/>
				</Suspense>
			</div>
			<div
				key={tab}
				className={clsx(
					styles["skins__choice"],
					side && styles[`skins__choice--from-${side}`]
				)}
			>
				<div className={styles["skins__notice"]}>
					<NoticeWidget
						text={tab === "skins" ? skinError : capes.error}
						kind="error"
					/>
				</div>
				{tab === "skins" ? <Lists.AllSkins wardrobe={skins} /> : <Lists.Capes wardrobe={capes} />}
			</div>
			<AnimatePresence>
				{adding.file && (
					<Skins.AddPopup
						key="add"
						file={adding.file}
						adding={adding}
					/>
				)}
				{skins.deleting.isAsking && (
					<Skins.DeletePopup
						key="delete-skin"
						title={t("skins.delete.title")}
						text={t("skins.delete.text")}
						deleting={skins.deleting}
					/>
				)}
				{capes.deleting.isAsking && (
					<Skins.DeletePopup
						key="delete-cape"
						title={t("skins.capes.delete.title")}
						text={t("skins.capes.delete.text")}
						deleting={capes.deleting}
					/>
				)}
			</AnimatePresence>
		</div>
	);
}

Wardrobe.displayName = "Wardrobe";

export const SkinsRoute = () => {
	const { t } = useTranslation();
	const { profile } = useAccount();
	const [tab, setTab] = useState<OpenTab>({ name: "skins", side: null });

	const openTab = (name: Tab) => {
		if (name !== tab.name) setTab({ name, side: TABS.indexOf(name) > TABS.indexOf(tab.name) ? "right" : "left" });
	}

	return (
		<section
			data-full-width
			className={styles["skins"]}
		>
			<header className={styles["skins__header"]}>
				<h1 className={styles["skins__title"]}>
					<WholePixelText>{t("skins.title")}</WholePixelText>
				</h1>
				{profile && (
					<TabsWidget
						label={t("skins.title")}
						tabs={[
							{ value: "skins", label: t("skins.title") },
							{ value: "capes", label: t("skins.capes.title") }
						]}
						value={tab.name}
						onChange={openTab}
					/>
				)}
			</header>
			{profile && (
				<Wardrobe
					key={profile.id}
					profile={profile}
					tab={tab}
				/>
			)}
		</section>
	);
}

SkinsRoute.displayName = "SkinsRoute";