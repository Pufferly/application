import clsx from "clsx";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowLeft2Icon } from "@/assets/icons/iconly/bold";
import { PopularPack } from "@/renderer/main_window/interfaces/catalog.interface";
import { HolidayCapWidget } from "@/renderer/main_window/widget/holiday-cap/holiday-cap.widget";
import styles from "@/renderer/main_window/widget/popular-packs/popular-packs.module.scss";
import { TooltipWidget, WholePixelText } from "@/shared/widget";

const CatalogButton = () => {
	const { t } = useTranslation();

	return (
		<TooltipWidget text={t("auth.soon")}>
			<button
				type="button"
				aria-disabled
				className={styles["popular-packs__catalog"]}
			>
				<WholePixelText>{t("home.popular.catalog")}</WholePixelText>
				<ArrowLeft2Icon
					size={16}
					className={styles["popular-packs__arrow"]}
				/>
			</button>
		</TooltipWidget>
	);
}

CatalogButton.displayName = "PopularPacks.CatalogButton";

const Card = ({ pack: { url, title, description, image, isIcon, loader, minecraftVersion } }: { pack: PopularPack }) => {
	const [isFailed, setIsFailed] = useState(false);

	return (
		<a
			href={url}
			target="_blank"
			rel="noreferrer"
			className={styles["popular-packs__card"]}
		>
			<span className={styles["popular-packs__cover"]}>
				{image && !isFailed && (
					<img
						src={image}
						alt=""
						draggable={false}
						className={clsx(
							styles["popular-packs__image"],
							{
								[styles["popular-packs__image--icon"]]: isIcon
							}
						)}
						onError={() => setIsFailed(true)}
					/>
				)}
			</span>
			<span className={styles["popular-packs__content"]}>
				<strong className={styles["popular-packs__name"]}>{title}</strong>
				<span className={styles["popular-packs__version"]}>{[loader, minecraftVersion].filter(Boolean).join(" · ")}</span>
				<span className={styles["popular-packs__description"]}>{description}</span>
			</span>
			<HolidayCapWidget place="packs" />
		</a>
	);
}

Card.displayName = "PopularPacks.Card";

const Skeleton = () => (
	<div
		aria-hidden
		className={styles["popular-packs__card"]}
	>
		<span className={styles["popular-packs__cover"]} />
		<span className={styles["popular-packs__content"]}>
			<span className={styles["popular-packs__line"]} />
			<span className={styles["popular-packs__line"]} />
			<span className={styles["popular-packs__line"]} />
			<span className={styles["popular-packs__line"]} />
		</span>
	</div>
);

Skeleton.displayName = "PopularPacks.Skeleton";

export const PopularPacks = { CatalogButton, Card, Skeleton }