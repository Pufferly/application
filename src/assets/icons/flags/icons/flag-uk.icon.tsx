import React from "react";

export const FlagUkIcon = React.memo<{
	size?: number;
	className?: string;
}>(({ size = 24, className }) => (
	<svg
		width={size}
		height={size}
		viewBox="0 0 512 512"
		fill="none"
		aria-hidden
		className={className}
		xmlns="http://www.w3.org/2000/svg"
	>
		<g fillRule="evenodd" strokeWidth="1pt">
			<path fill="gold" d="M0 0h512v512H0z"/>
			<path fill="#0057b8" d="M0 0h512v256H0z"/>
		</g>
	</svg>
));

FlagUkIcon.displayName = "FlagUkIcon";