import React from "react";

export const CheckIcon = React.memo<{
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
			d="M5 12.5l4.5 4.5L19 7.5"
		/>
	</svg>
));

CheckIcon.displayName = "CheckIcon";