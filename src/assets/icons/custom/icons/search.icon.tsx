import React from "react";

export const SearchIcon = React.memo<{
	size?: number;
	className?: string;
}>(({ size = 24, className }) => (
	<svg
		width={size}
		height={size}
		viewBox="0 0 24 24"
		fill="none"
		aria-hidden
		className={className}
		xmlns="http://www.w3.org/2000/svg"
	>
		<path
			stroke="currentColor"
			strokeWidth={2}
			strokeLinecap="round"
			d="M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14M16 16l4 4"
		/>
	</svg>
));

SearchIcon.displayName = "SearchIcon";