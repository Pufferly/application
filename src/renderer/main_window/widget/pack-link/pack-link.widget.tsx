import { PropsWithChildren } from "react";
import { generatePath, Link } from "react-router";
import { ROUTES } from "@/renderer/main_window/constants/routes.constant";
import { PackSource } from "@/renderer/main_window/interfaces/catalog.interface";

interface PackLinkWidgetProps {
	pack: { source: PackSource; slug: string; url: string }
	className: string;
}

export const PackLinkWidget = ({ pack: { source, slug, url }, className, children }: PropsWithChildren<PackLinkWidgetProps>) => source === "modrinth" ? (
	<Link
		to={generatePath(ROUTES.catalogPack, { slug })}
		draggable={false}
		className={className}
	>
		{children}
	</Link>
) : (
	<a
		href={url}
		target="_blank"
		rel="noreferrer"
		draggable={false}
		className={className}
	>
		{children}
	</a>
);

PackLinkWidget.displayName = "PackLinkWidget";