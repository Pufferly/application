import React from "react";

export const ElyIcon = React.memo<{
	size?: number;
	className?: string;
}>(({ size = 24, className }) => (
	<svg
		width={size}
		height={size}
		viewBox="0 0 20 20"
		fill="none"
		shapeRendering="crispEdges"
		aria-hidden
		className={className}
		xmlns="http://www.w3.org/2000/svg"
	>
		<rect width="20" height="20" fill="#007E59"/>
		<g fill="#FFFFFF">
			<rect x="7" y="5" width="6" height="2"/>
			<rect x="7" y="7" width="2" height="2"/>
			<rect x="7" y="9" width="6" height="2"/>
			<rect x="7" y="11" width="2" height="2"/>
			<rect x="7" y="13" width="6" height="2"/>
		</g>
	</svg>
));

ElyIcon.displayName = "ElyIcon";