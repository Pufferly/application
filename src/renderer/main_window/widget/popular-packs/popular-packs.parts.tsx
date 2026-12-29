import clsx from "clsx";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { ArrowLeft2Icon } from "@/assets/icons/iconly/bold";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { PopularPack } from "@/renderer/main_window/interfaces/catalog.interface";
import { HolidayCapWidget } from "@/renderer/main_window/widget/holiday-cap/holiday-cap.widget";
import { PackLinkWidget } from "@/renderer/main_window/widget/pack-link/pack-link.widget";
import styles from "@/renderer/main_window/widget/popular-packs/popular-packs.module.scss";
import { WholePixelText } from "@/shared/widget";

const CatalogLink = () => {
	const { t } = useTranslation();

	return (
		<Link
			to={ROUTES.catalog}
			draggable={false}
			className={styles["popular-packs__catalog"]}
		>
			<WholePixelText>{t("home.popular.catalog")}</WholePixelText>
			<ArrowLeft2Icon
				size={16}
				className={styles["popular-packs__arrow"]}
			/>
		</Link>
	);
}

CatalogLink.displayName = "PopularPacks.CatalogLink";

const Card = ({ pack }: { pack: PopularPack }) => {
	const { title, description, image, isIcon, loader, minecraftVersion } = pack;
	const [isFailed, setIsFailed] = useState(false);

	return (
		<PackLinkWidget
			pack={pack}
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
		</PackLinkWidget>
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

export const PopularPacks = { CatalogLink, Card, Skeleton }